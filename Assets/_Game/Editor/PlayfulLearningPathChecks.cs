using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

// Explicit local QA request; fixtures never reach the API or become scene data.
[InitializeOnLoad]
public static class PlayfulLearningPathChecks
{
    const string Root = PlayfulLearningPathAuthoring.Evidence, Key = "GameGiaoDuc.PlayfulPath.QA";
    static double after;

    static PlayfulLearningPathChecks()
    {
        after = EditorApplication.timeSinceStartup + 3;
        EditorApplication.update += Tick;
    }

    static void Stage(string name)
    {
        SessionState.SetString(Key, name);
        after = EditorApplication.timeSinceStartup + 2;
    }

    static void Check(bool condition, string message)
    {
        if (!condition)
            throw new Exception(message);
    }

    static PathDto Fixture(int count = 5)
    {
        var names = new[] {
            "Cộng trừ trong phạm vi 20",
            "Nhân chia cơ bản",
            "Làm quen với phân số",
            "Hình học và đo lường",
            "Thử thách tổng hợp"
            };
        return new PathDto
        {
            topic = new TopicDto { title = "Toán cơ bản – Hành trình 5 bài" },
            totalLevels = count,
            completedLevels = 1,
            units = new[]{new UnitDto{title="Nền tảng Toán học",order=1,levels=Enumerable.Range(
                1,
                count).Select(i=>new PathLevelDto{
                id="preview-"
                    +i,order=i,title="LV"
                        +i
                        +" · "
                        +names[(i-1)%5],description="Cùng ôn tập kiến thức và khám phá điều mới qua từng câu hỏi.",
                available=true,isUnlocked=i<=2,completed=i==1,bestStars=i==1
                    ?3
                    :0,count=10,seconds=15,passPercent=60,gameMode="CLASSIC_QUIZ",reason="Hoàn thành bài trước để mở khóa."}).ToArray()}}
        };
    }

    static LearningPathView View() => UnityEngine.Object.FindFirstObjectByType<LearningPathView>();

    static UiScreen PathScreen(LearningPathView v) => v.GetComponent<LearningSceneScreens>().Get("path", v.ui.path);

    static void Path(LearningPathView v, PathDto data, float scroll = 1)
    {
        v.Path(data, scroll, l => v.Detail(l, () => { }), () => { }, () => { }, () => { }, () => { }, () => { });
    }

    [MenuItem("GameGiaoDuc/UI/Check Approved Playful Learning Path")]
    public static void Request()
    {
        Directory.CreateDirectory(Root);
        File.WriteAllText(Root + "qa.request", DateTime.UtcNow.ToString("o"));
    }

    static void Tick()
    {
        if (EditorApplication.timeSinceStartup < after
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode && !EditorApplication.isPlaying)
            return;
        var stage = SessionState.GetString(Key, "");
        try
        {
            if (stage == "")
            {
                if (!File.Exists(Root + "qa.request"))
                    return;
                if (EditorApplication.isPlaying)
                    throw new Exception("Stop existing Play before requesting authoring QA.");
                File.Move(Root + "qa.request", Root + "qa.running");
                PlayfulLearningPathAuthoring.Apply();
                Stage("checks");
                EditorApplication.isPlaying = true;
                return;
            }
            var v = View();
            if (stage == "checks")
            {
                if (!EditorApplication.isPlaying)
                    return;
                HierarchyAuthoring.CheckLearning();
                v.GetComponent<LearningPathController>().enabled = false;
                v.Busy(false);
                var fixture = Fixture();
                Path(v, fixture);
                var s = PathScreen(v);
                Check(
                    s.content.GetComponentsInChildren<JoyfulLevelNode>().Length == 5,
                    "Expected five real prefab nodes.");
                var nodes = s.content.GetComponentsInChildren<JoyfulLevelNode>();
                Check(
                    nodes[0].check.gameObject.activeSelf && nodes[0].stars.Count(x => x.gameObject.activeSelf) == 3,
                    "Completed node check/stars missing.");
                Check(
                    nodes[1].readyHint.activeSelf && !nodes[2].readyHint.activeSelf,
                    "Ready hint must follow unlock state.");
                Check(
                    nodes.All(n => n.pedestal.transform.GetSiblingIndex() < n.GetComponent<UiScreen>().buttons[0].transform.GetSiblingIndex()),
                    "Node face must render above pedestal.");
                Check(
                    s.buttons[0].GetComponentInChildren<TMPro.TextMeshProUGUI>().color.g < .9f,
                    "Active sidebar label must contrast with pale surface.");
                int classes = 0, settings = 0;
                var layout = s.GetComponent<JoyfulPathScreen>();
                layout.Bind(() => classes++, () => settings++);
                layout.classrooms.onClick.Invoke();
                layout.settings.onClick.Invoke();
                Check(classes == 1 && settings == 1, "Sidebar actions missing.");
                var label = s.texts[1];
                var position = label.rectTransform.anchoredPosition;
                label.rectTransform.anchoredPosition = position + Vector2.one;
                Path(v, fixture);
                Check(
                    label.rectTransform.anchoredPosition == position + Vector2.one,
                    "Binding overwrote Inspector layout.");
                label.rectTransform.anchoredPosition = position;
                Stage("path");
                return;
            }
            if (stage == "path")
            {
                ScreenCapture.CaptureScreenshot(Root + "editor-path.png");
                Stage("result");
                return;
            }
            if (stage == "result")
            {
                var levels = Fixture().units[0].levels;
                v.Results(
                    new ResultDto { stars = 3, score = 1780, correctUnits = 10, totalUnits = 10, accuracy = 100 },
                    levels[0],
                    levels[1],
                    () => { },
                    () => { },
                    () => { });
                var result = v.GetComponent<LearningSceneScreens>().Get("result", v.ui.result);
                Check(result.stars.All(s => s.sprite == v.theme.star), "Stars must use actual star sprite.");
                Check(
                    result.buttons[0].GetComponentInChildren<TMPro.TextMeshProUGUI>().text == "Học bài 2",
                    "Next button must identify actual lesson.");
                Stage("result-capture");
                return;
            }
            if (stage == "result-capture")
            {
                ScreenCapture.CaptureScreenshot(Root + "editor-result.png");
                Stage("detail-show");
                return;
            }
            if (stage == "detail-show")
            {
                Path(v, Fixture());
                v.Detail(Fixture().units[0].levels[1], () => { });
                Stage("detail");
                return;
            }
            if (stage == "detail")
            {
                ScreenCapture.CaptureScreenshot(Root + "editor-detail.png");
                Stage("long-show");
                return;
            }
            if (stage == "long-show")
            {
                Path(v, Fixture(12), 0);
                Stage("long");
                return;
            }
            if (stage == "long")
            {
                var s = PathScreen(v);
                Check(s.content.GetComponentsInChildren<JoyfulLevelNode>().Length == 12, "Long path nodes missing.");
                Check(s.content.rect.height > s.scrolls[0].viewport.rect.height, "Long path must scroll.");
                ScreenCapture.CaptureScreenshot(Root + "editor-long-bottom.png");
                Stage("locked-show");
                return;
            }
            if (stage == "locked-show")
            {
                var data = Fixture();
                data.units[0].levels[2].available = false;
                Path(v, data);
                v.Detail(data.units[0].levels[2], () => { });
                Check(
                    !v.GetComponent<LearningSceneScreens>().Get("modal", v.ui.detail).buttons[0].interactable,
                    "Locked/unsupported lesson start enabled.");
                Stage("locked");
                return;
            }
            if (stage == "locked")
            {
                ScreenCapture.CaptureScreenshot(Root + "editor-locked.png");
                Stage("exit");
                return;
            }
            if (stage == "exit")
            {
                EditorApplication.isPlaying = false;
                Stage("done");
                return;
            }
            if (stage == "done" && !EditorApplication.isPlaying)
            {
                File.WriteAllText(
                    Root + "checks.txt",
                    "PASS existing51 callback checks,16 stable roots; five-node states, sidebar callbacks, Inspector layout preserved, real stars/next label,12-node scroll, locked/unsupported detail; actual screenshots captured\n"
                        + DateTime.UtcNow.ToString("o"));
                File.Move(Root + "qa.running", Root + "qa.completed-" + DateTime.UtcNow.Ticks);
                SessionState.SetString(Key, "");
                EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
                Debug.Log("PLAYFUL_PATH_QA_PASS");
            }
        }
        catch (Exception e)
        {
            Directory.CreateDirectory(Root);
            File.WriteAllText(Root + "qa-error.txt", stage + "\n" + e);
            SessionState.SetString(Key, "");
            if (File.Exists(Root + "qa.running"))
                File.Move(Root + "qa.running", Root + "qa.failed-" + DateTime.UtcNow.Ticks);
            if (EditorApplication.isPlaying)
                EditorApplication.isPlaying = false;
            Debug.LogException(e);
        }
    }
}
