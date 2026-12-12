using System;
using System.IO;
using System.Linq;
using System.Reflection;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

// Explicit, opt-in presentation regression. No fixture content ships in players.
[InitializeOnLoad]
public static class LessonMilestoneChecks
{
    const string Key = "GameGiaoDuc.LessonMilestones.Checks", Root = LessonMilestoneAuthoring.Evidence;

    static LessonMilestoneChecks()
    {
        EditorApplication.update += Tick;
    }

    static void Check(bool value, string name)
    {
        if (!value)
            throw new Exception(name);
        File.AppendAllText(Root + "checks.log", "PASS " + name + "\n");
    }

    public static void Run()
    {
        Directory.CreateDirectory(Root);
        File.WriteAllText(Root + "checks.log", "");
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        LessonMilestoneAuthoring.Apply();
        Logic();
        SessionState.SetBool(Key + ".hadMotion", PlayerPrefs.HasKey("reducedMotion"));
        SessionState.SetInt(Key + ".motion", PlayerPrefs.GetInt("reducedMotion", 0));
        SessionState.SetString(Key, "play");
        EditorApplication.isPlaying = true;
    }

    static void Logic()
    {
        var m = new LessonMilestones();
        m.Begin("a");
        for (int i = 1; i <= 3; i++)
            m.Observe("a" + i, i, 10, true);
        Check(m.Pending == LessonMilestone.ThreeCorrect, "Three confirmed correct answers trigger streak");
        m.Observe("a3", 3, 10, true);
        Check(
            m.Completed == 3 && m.Consume() == LessonMilestone.ThreeCorrect,
            "Reconciled feedback cannot count twice or erase pending");
        m.Begin("a");
        m.Observe("a4", 4, 10, true);
        Check(m.Pending == LessonMilestone.None, "Same session start retry preserves once-per-run state");
        m.Observe("a5", 5, 10, false);
        Check(m.Consume() == LessonMilestone.Halfway, "Halfway is independent of answer correctness");
        for (int i = 6; i <= 9; i++)
            m.Observe("a" + i, i, 10, true);
        Check(m.Pending == LessonMilestone.None, "Long streak and later midpoint never repeat");
        m.Begin("b");
        m.Observe("b1", 1, 10, true);
        m.Observe("b2", 2, 10, false);
        m.Observe("b3", 3, 10, true);
        Check(m.Pending == LessonMilestone.None, "Wrong/timeout-style confirmation breaks streak");
        m.Observe("b4", 4, 10, true);
        m.Observe("b5", 5, 10, true);
        Check(
            m.Consume() == (LessonMilestone.ThreeCorrect | LessonMilestone.Halfway),
            "Streak and halfway at same item merge");
        Check(m.Consume() == LessonMilestone.None, "Dismissed milestone is consumed once");
        m.Begin("c");
        for (int i = 1; i <= 3; i++)
            m.Observe("c" + i, i, 5, true);
        Check(
            m.Consume() == (LessonMilestone.ThreeCorrect | LessonMilestone.Halfway),
            "Odd item count rounds halfway up (Matching boards)");
        m.Begin("d");
        for (int i = 1; i <= 3; i++)
        {
            m.Observe("d" + i, i, 3, true);
            if (i == 2)
                Check(m.Consume() == LessonMilestone.Halfway, "Short lesson midpoint");
        }
        Check(m.Pending == LessonMilestone.None, "Final answer goes directly to result");
        m.Begin("e");
        m.Observe("e1", 1, 1, true);
        Check(m.Pending == LessonMilestone.None, "One-item lesson has no interlude");
        m.Begin("f");
        m.Observe("f1", 1, 10, true);
        m.Observe("f3", 3, 10, true);
        m.Observe("f4", 4, 10, true);
        Check(m.Pending == LessonMilestone.None, "Skipped confirmations cannot manufacture a three-answer streak");
        m.Observe("f4", 5, 10, true);
        m.Observe(null, 5, 10, true);
        m.Observe("invalid", 11, 10, true);
        Check(m.Completed == 4, "Invalid/duplicate item IDs do not count");
        m.Clear();
        m.Observe("x", 1, 10, true);
        Check(m.Completed == 0 && m.Pending == LessonMilestone.None, "Logout/clear removes all transient state");
    }

    static void Tick()
    {
        var stage = SessionState.GetString(Key, "");
        if (stage == "" || EditorApplication.isCompiling || EditorApplication.isUpdating)
            return;
        try
        {
            if (stage == "play" && EditorApplication.isPlaying)
            {
                var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                var controller = view.GetComponent<LearningPathController>();
                controller.StopAllCoroutines();
                controller.enabled = false;
                view.Busy(false);
                HierarchyAuthoring.CheckLearning();
                var bindings = view.GetComponent<LearningSceneScreens>();
                var root = bindings.Get("milestone", view.ui.milestone);
                var shell = view.GetComponentInChildren<UiShell>(true);
                int clicks = 0;
                PlayerPrefs.SetInt("reducedMotion", 1);
                view.Milestone(LessonMilestone.ThreeCorrect, 3, 10, false, () => clicks++);
                var m = root.GetComponent<LessonMilestoneScreen>();
                Check(
                    view.Screen == "milestone"
                        && root.gameObject.activeInHierarchy
                        && !shell.home.gameObject.activeSelf,
                    "Authored milestone screen active; home navigation hidden");
                Check(
                    m.heading.text == "3 câu đúng liên tiếp!" && m.subtitle.text == "Bạn đang làm rất tốt!",
                    "Approved wording uses Bạn");
                Check(
                    m.streakBadge.activeSelf
                        && !m.halfwayDots.activeSelf
                        && Mathf.Approximately(m.progress.fillAmount, .3f),
                    "Streak badge and server item progress");
                root.buttons[0].onClick.Invoke();
                Check(clicks == 1, "Continue callback bound once");
                view.Milestone(LessonMilestone.Halfway, 5, 10, false, () => clicks++);
                root.buttons[0].onClick.Invoke();
                Check(
                    clicks == 2
                        && m.heading.text == "Đã đi được nửa bài học!"
                        && !m.streakBadge.activeSelf
                        && m.halfwayDots.activeSelf,
                    "Reused screen midpoint and callback do not retain stale state");
                Check(m.dots.Count(d => d.color == m.filled) == 5, "Halfway progress dots");
                view.Milestone(LessonMilestone.ThreeCorrect | LessonMilestone.Halfway, 3, 5, true, () => { });
                Check(
                    m.heading.text == "3 bảng ghép đúng liên tiếp!"
                        && m.subtitle.text.Contains("nửa bài học")
                        && m.count.text == "3 / 5 bảng"
                        && m.streakBadge.activeSelf
                        && m.halfwayDots.activeSelf,
                    "Merged Matching message uses boards and both milestones");
                // Reach actual controller feedback hook with repeated server confirmations.
                var flags = BindingFlags.Instance | BindingFlags.NonPublic;
                var type = controller.GetType();
                var tracker = (LessonMilestones)type.GetField("milestones", flags).GetValue(controller);
                tracker.Begin("controller-fixture");
                type.GetField("busy", flags).SetValue(controller, false);
                type.GetField("currentMode", flags).SetValue(controller, "CLASSIC_QUIZ");
                for (int i = 1; i <= 3; i++)
                {
                    type.GetField(
                        "question",
                        flags).SetValue(
                            controller,
                            new PathQuestionDto { id = "item" + i, sequence = i, totalItems = 10 });
                    type.GetMethod(
                        "ShowFeedback",
                        flags).Invoke(
                            controller,
                            new object[] { new PathFeedbackDto {
                                correct = true,
                                correctAnswer = "A",
                                explanation = "Fixture"
                                } });
                }
                type.GetMethod(
                    "ShowFeedback",
                    flags).Invoke(
                        controller,
                        new object[] { new PathFeedbackDto {
                            correct = true,
                            correctAnswer = "A",
                            explanation = "Fixture"
                            } });
                Check(
                    view.Screen == "feedback" && tracker.Pending == LessonMilestone.ThreeCorrect,
                    "Milestone waits until confirmed answer feedback is dismissed");
                type.GetMethod("ContinueAfterFeedback", flags).Invoke(controller, null);
                Check(
                    view.Screen == "milestone" && tracker.Pending == LessonMilestone.None,
                    "Controller inserts milestone before fetching next item");
                type.GetMethod("ContinueAfterFeedback", flags).Invoke(controller, null);
                Check(view.Screen == "milestone", "Repeated feedback Continue cannot skip interlude");
                SessionState.SetString(Key, "motion");
                SessionState.SetFloat(Key + ".after", (float)EditorApplication.timeSinceStartup + .5f);
                return;
            }
            if (stage == "motion"
                && EditorApplication.isPlaying
                && EditorApplication.timeSinceStartup > SessionState.GetFloat(Key + ".after", 0))
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                var root = v.GetComponent<LearningSceneScreens>().Get("milestone", v.ui.milestone);
                var owl = root.GetComponent<LessonMilestoneScreen>().companion;
                Check(
                    owl.MotionSuppressed && owl.celebrationStars.All(s => !s.gameObject.activeSelf),
                    "Reduced motion suppresses celebration without blocking Continue");
                SessionState.SetString(Key, "done");
                EditorApplication.isPlaying = false;
                return;
            }
            if (stage == "done" && !EditorApplication.isPlaying && !EditorApplication.isPlayingOrWillChangePlaymode)
            {
                if (SessionState.GetBool(Key + ".hadMotion", false))
                    PlayerPrefs.SetInt("reducedMotion", SessionState.GetInt(Key + ".motion", 0));
                else
                    PlayerPrefs.DeleteKey("reducedMotion");
                PlayerPrefs.Save();
                File.WriteAllText(
                    Root + "checks.txt",
                    "PASS deterministic milestone boundaries, controller feedback hooks, authored UI, callbacks, reduced motion, existing UI regression.\n");
                SessionState.SetString(Key, "");
                EditorApplication.Exit(0);
            }
        }
        catch (Exception e)
        {
            File.WriteAllText(Root + "checks-error.txt", e.ToString());
            SessionState.SetString(Key, "");
            Debug.LogException(e);
            EditorApplication.Exit(1);
        }
    }
}
