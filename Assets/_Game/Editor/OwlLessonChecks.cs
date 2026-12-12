using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.UI;

// Explicit opt-in Editor queue: sample data is never included in the player.
[InitializeOnLoad]
public static class OwlLessonChecks
{
    const string Root = OwlLessonAuthoring.Evidence, Key = "GameGiaoDuc.OwlLesson.QA";
    static double after;
    static bool building;

    static OwlLessonChecks()
    {
        after = EditorApplication.timeSinceStartup + 3;
        EditorApplication.update += Tick;
    }

    static void Stage(string s)
    {
        SessionState.SetString(Key, s);
        after = EditorApplication.timeSinceStartup + 1.5;
    }

    static void Check(bool ok, string name)
    {
        if (!ok)
            throw new Exception(name);
        File.AppendAllText(Root + "checks.log", "PASS " + name + "\n");
    }

    static LearningPathView View() => UnityEngine.Object.FindFirstObjectByType<LearningPathView>();

    static UiScreen Screen() => View().GetComponentsInChildren<UiScreen>().First(s => s.transform.parent == View().GetComponentInChildren<UiShell>().body);

    static PathQuestionDto Item(bool longText = false) => new PathQuestionDto
    {
        sequence = 3,
        totalItems = 10,
        allowedSeconds = 15,
        totalScore = 280,
        streak = 2,
        text = longText
            ? string.Join(
                " ",
                Enumerable.Repeat(
                    "Một chiếc bánh được chia thành bốn phần bằng nhau. Hãy suy nghĩ và chọn đáp án phù hợp.",
                    12))
            : "Phân số nào bằng một nửa chiếc bánh?",
        options = new[] {
            new OptionDto { id = "a", text = "Một phần hai (1/2)" },
            new OptionDto { id = "b", text = "Một phần ba (1/3)" },
            new OptionDto { id = "c", text = "Một phần tư (1/4)" },
            new OptionDto { id = "d", text = "Ba phần tư (3/4)" }
            }
    };

    static PathFeedbackDto Feedback(
        bool correct,
        bool longText = false) => new PathFeedbackDto
        {
            correct = correct,
            awardedScore = correct ? 180 : 0,
            speedBonus = correct ? 50 : 0,
            comboBonus = correct ? 30 : 0,
            correctAnswer = "Một phần hai (1/2)",
            explanation = longText
                ? string.Join(
                    "\n",
                    Enumerable.Repeat(
                        "Hai phần tư bằng một phần hai vì cả tử số và mẫu số đều chia cho 2. Mình cùng quan sát những phần bánh bằng nhau nhé!",
                        12))
                : "Hai phần tư bằng một phần hai. Khi chia cả tử số và mẫu số cho 2, ta được 1/2."
        };

    static void Capture(string name)
    {
        ScreenCapture.CaptureScreenshot(Root + "editor-" + name + ".png");
    }

    static void Tick()
    {
        if (building
            || EditorApplication.timeSinceStartup < after
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode && !EditorApplication.isPlaying)
            return;
        string stage = SessionState.GetString(Key, "");
        try
        {
            if (stage == "")
            {
                if (File.Exists(Root + "author.request"))
                {
                    if (EditorApplication.isPlaying)
                        return;
                    File.Move(Root + "author.request", Root + "author.running");
                    OwlLessonAuthoring.Apply();
                    File.Move(Root + "author.running", Root + "author.completed-" + DateTime.UtcNow.Ticks);
                    return;
                }
                if (File.Exists(Root + "qa.request"))
                {
                    if (EditorApplication.isPlaying)
                        return;
                    File.Move(Root + "qa.request", Root + "qa.running");
                    File.WriteAllText(Root + "checks.log", "");
                    SessionState.SetBool(Key + ".hadMotion", PlayerPrefs.HasKey("reducedMotion"));
                    SessionState.SetInt(Key + ".motion", PlayerPrefs.GetInt("reducedMotion", 0));
                    Stage("setup");
                    EditorApplication.ExecuteMenuItem("Window/General/Game");
                    EditorApplication.isPlaying = true;
                    return;
                }
                if (File.Exists(Root + "build.request") && !EditorApplication.isPlaying)
                {
                    File.Move(Root + "build.request", Root + "build.running");
                    building = true;
                    try
                    {
                        if (!File.Exists(Root + "checks.txt"))
                            throw new Exception("Owl UI checks required before builds.");
                        Build(BuildTarget.StandaloneWindows64, "Windows/GameGiaoDuc.exe");
                        Build(BuildTarget.WebGL, "WebGL");
                        File.WriteAllText(
                            Root + "build-result.txt",
                            "PASS Windows and WebGL production builds, zero errors\n" + DateTime.UtcNow.ToString("o"));
                        File.Move(Root + "build.running", Root + "build.completed-" + DateTime.UtcNow.Ticks);
                    }
                    finally
                    {
                        building = false;
                    }
                    return;
                }
                return;
            }
            var v = View();
            if (!EditorApplication.isPlaying && stage != "done")
                return;
            if (stage == "setup")
            {
                HierarchyAuthoring.CheckLearning();
                v.GetComponent<LearningPathController>().StopAllCoroutines();
                v.GetComponent<LearningPathController>().enabled = false;
                v.Busy(false);
                PlayerPrefs.SetInt("reducedMotion", 0);
                v.Question(Item(), _ => { }, () => { });
                var s = Screen();
                var visuals = s.GetComponent<LessonVisuals>();
                var owl = visuals.companion;
                Check(
                    owl.question
                        && owl.correct
                        && owl.encourage
                        && owl.question != owl.correct
                        && owl.encourage != owl.question,
                    "Three distinct owl sprites are bound");
                Check(
                    owl.CurrentMood == OwlCompanion.Mood.Question && owl.artwork.sprite == owl.question,
                    "Question pose");
                Check(
                    Mathf.Approximately(visuals.lessonProgress.fillAmount, .2f),
                    "Progress uses server item sequence");
                Check(
                    s.timerFill.gameObject.activeInHierarchy && s.content.gameObject.activeInHierarchy,
                    "Timer and answers visible");
                Check(s.content.GetComponentsInChildren<Button>().Length == 4, "Four authored answer instances");
                Stage("question");
                return;
            }
            if (stage == "question")
            {
                Capture("question");
                var owl = Screen().GetComponent<LessonVisuals>().companion;
                SessionState.SetFloat(Key + ".y", owl.motionRoot.anchoredPosition.y);
                Stage("motion");
                return;
            }
            if (stage == "motion")
            {
                var owl = Screen().GetComponent<LessonVisuals>().companion;
                Check(
                    Mathf.Abs(owl.motionRoot.anchoredPosition.y - SessionState.GetFloat(Key + ".y", 0)) > .001f,
                    "Owl animates across frames");
                PlayerPrefs.SetInt("reducedMotion", 1);
                Stage("reduce");
                return;
            }
            if (stage == "reduce")
            {
                var owl = Screen().GetComponent<LessonVisuals>().companion;
                Check(
                    owl.MotionSuppressed
                        && owl.motionRoot.anchoredPosition == Vector2.zero
                        && owl.celebrationStars.All(s => !s.gameObject.activeSelf),
                    "Reduced motion restores authored pose and hides particles");
                PlayerPrefs.SetInt("reducedMotion", 0);
                v.Feedback(Feedback(true), () => { });
                var visual = Screen().GetComponent<LessonVisuals>();
                Check(
                    visual.companion.CurrentMood == OwlCompanion.Mood.Correct
                        && visual.companion.artwork.sprite == visual.companion.correct,
                    "Correct pose");
                Check(
                    visual.pointsValue.text == "+180"
                        && visual.speedValue.text == "+50"
                        && visual.comboValue.text == "+30",
                    "Feedback cards show DTO totals and bonuses");
                Stage("correct");
                return;
            }
            if (stage == "correct")
            {
                Capture("correct");
                Stage("show-incorrect");
                return;
            }
            if (stage == "show-incorrect")
            {
                v.Feedback(Feedback(false), () => { });
                Check(
                    Screen().GetComponent<LessonVisuals>().companion.CurrentMood == OwlCompanion.Mood.Encourage,
                    "Incorrect pose is encouraging");
                Stage("incorrect");
                return;
            }
            if (stage == "incorrect")
            {
                Capture("incorrect");
                Stage("show-long");
                return;
            }
            if (stage == "show-long")
            {
                v.Question(Item(true), _ => { }, () => { });
                Check(
                    Screen().scrolls[0].content.rect.height > Screen().scrolls[0].viewport.rect.height,
                    "Long question scrolls");
                v.Feedback(Feedback(false, true), () => { });
                var visual = Screen().GetComponent<LessonVisuals>();
                Check(
                    visual.explanationScroll.content.rect.height > visual.explanationScroll.viewport.rect.height,
                    "Long answer explanation scrolls");
                Stage("long");
                return;
            }
            if (stage == "long")
            {
                Capture("long-explanation");
                Stage("show-result");
                return;
            }
            if (stage == "show-result")
            {
                int replay = 0, back = 0, next = 0;
                var result = new ResultDto
                {
                    score = 1780,
                    correctUnits = 10,
                    totalUnits = 10,
                    accuracy = 100,
                    stars = 3
                };
                var level = new PathLevelDto { order = 2, isUnlocked = true, available = true };
                v.Results(result, null, level, () => replay++, () => back++, () => next++);
                var s = Screen();
                s.buttons[0].onClick.Invoke();
                Check(next == 1 && replay == 0, "Passing next-level button");
                s.buttons[1].onClick.Invoke();
                Check(back == 1, "Result return navigation");
                v.Results(result, null, null, () => replay++, () => back++, () => next++);
                Screen().buttons[0].onClick.Invoke();
                Check(replay == 1 && next == 1, "Last-level primary replays instead of an unavailable next level");
                result.stars = 0;
                v.Results(result, null, level, () => replay++, () => back++, () => next++);
                Screen().buttons[0].onClick.Invoke();
                Check(
                    replay == 2
                        && next == 1
                        && Screen().GetComponent<LessonVisuals>().companion.CurrentMood == OwlCompanion.Mood.Encourage,
                    "Failed result replays with encouraging owl");
                v.Results(result, null, null, () => replay++, () => back++, () => next++, false, false);
                Screen().buttons[0].onClick.Invoke();
                Check(
                    back == 2 && !Screen().buttons[1].gameObject.activeSelf,
                    "Revoked class access returns without replay");
                result.stars = 3;
                v.Results(result, null, level, () => { }, () => { }, () => { });
                var vis = Screen().GetComponent<LessonVisuals>();
                Check(
                    vis.pointsValue.text == "1780" && vis.accuracyValue.text == "100%" && vis.starsValue.text == "3/3",
                    "Result cards show DTO score accuracy and stars");
                Stage("result");
                return;
            }
            if (stage == "result")
            {
                Capture("result");
                EditorApplication.isPlaying = false;
                Stage("done");
                return;
            }
            if (stage == "done" && !EditorApplication.isPlaying)
            {
                if (SessionState.GetBool(Key + ".hadMotion", false))
                    PlayerPrefs.SetInt("reducedMotion", SessionState.GetInt(Key + ".motion", 0));
                else
                    PlayerPrefs.DeleteKey("reducedMotion");
                PlayerPrefs.Save();
                File.WriteAllText(
                    Root + "checks.txt",
                    "PASS presentation fixtures, existing UI callback/Matching regressions, authored roots, owl moods, animation/reduced motion, long text, result navigation. Not an API/end-to-end player test.\n"
                        + DateTime.UtcNow.ToString("o"));
                File.Move(Root + "qa.running", Root + "qa.completed-" + DateTime.UtcNow.Ticks);
                SessionState.SetString(Key, "");
                EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
            }
        }
        catch (Exception e)
        {
            File.WriteAllText(Root + "error.txt", stage + "\n" + e);
            foreach (var kind in new[] { "author", "qa", "build" })
                if (File.Exists(Root + kind + ".running"))
                    File.Move(Root + kind + ".running", Root + kind + ".failed-" + DateTime.UtcNow.Ticks);
            SessionState.SetString(Key, "");
            if (EditorApplication.isPlaying)
                EditorApplication.isPlaying = false;
            Debug.LogException(e);
        }
    }

    static void Build(BuildTarget target, string relative)
    {
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new Exception("Build support unavailable: " + target);
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            if (target == BuildTarget.WebGL)
            {
                PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
                PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            }
            string output = OwlLessonAuthoring.BuildRoot + relative;
            Directory.CreateDirectory(Path.GetDirectoryName(output));
            File.AppendAllText(
                Root + "build-progress.txt",
                "START " + target + " " + DateTime.UtcNow.ToString("o") + "\n");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                target = target,
                locationPathName = output,
                options = BuildOptions.None
            });
            File.AppendAllText(
                Root + "build-progress.txt",
                target
                    + " "
                    + report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n");
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors != 0)
                throw new Exception("Build failed: " + target);
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
