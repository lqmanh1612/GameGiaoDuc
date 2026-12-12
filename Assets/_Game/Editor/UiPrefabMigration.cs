using System;
using System.IO;
using System.Linq;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;

public static class UiPrefabMigration
{
    const string Folder = "Assets/_Game/Prefabs/UI/Screens";
    static PrefabLayoutSource source;
    static LearningUiCatalog catalog;

    static UiScreen Bind(GameObject go)
    {
        var s = go.GetComponent<UiScreen>() ?? go.AddComponent<UiScreen>();
        s.texts = go.GetComponentsInChildren<TextMeshProUGUI>(true)
            .Where(t => !t.GetComponentInParent<Button>(true)
                && !t.GetComponentInParent<TMP_InputField>(true)
                && t.name != "EmptyState")
            .ToArray();
        s.buttons = go.GetComponentsInChildren<Button>(true);
        s.inputs = go.GetComponentsInChildren<TMP_InputField>(true);
        s.scrolls = go.GetComponentsInChildren<ScrollRect>(true);
        s.images = go.GetComponentsInChildren<Image>(true);
        return s;
    }

    static UiScreen Save(GameObject go, string name)
    {
        go.name = name;
        var s = Bind(go);
        var prefab = PrefabUtility.SaveAsPrefabAsset(go, Folder + "/" + name + ".prefab").GetComponent<UiScreen>();
        Debug.Log("UI_PREFAB " + name + " texts=" + s.texts.Length + " buttons=" + s.buttons.Length);
        return prefab;
    }

    static UiScreen Screen(string name, bool overlay = false, Action<UiScreen> configure = null)
    {
        var go = UnityEngine.Object.Instantiate((overlay ? source.overlay : source.body).gameObject);
        go.SetActive(true);
        var rect = (RectTransform)go.transform;
        rect.anchoredPosition = Vector2.zero;
        var s = Bind(go);
        configure?.Invoke(s);
        var saved = Save(go, name);
        UnityEngine.Object.DestroyImmediate(go);
        return saved;
    }

    static void Empty(UiScreen s)
    {
        var t = UiKit.Text(s.transform, "Chưa có nội dung được xuất bản.", 24, 140, 800, 80, source.theme, 26);
        t.name = "EmptyState";
        s.emptyState = t.gameObject;
        s.emptyState.SetActive(false);
    }

    static void ClearContent(UiScreen s)
    {
        s.content = s.scrolls[0].content;
        foreach (Transform child in s.content.Cast<Transform>().ToArray())
            UnityEngine.Object.DestroyImmediate(child.gameObject);
    }

    static void Grid(RectTransform rect, Vector2 size, int columns, float spacing)
    {
        var grid = rect.gameObject.AddComponent<GridLayoutGroup>();
        grid.cellSize = size;
        grid.spacing = new Vector2(spacing, spacing);
        grid.constraint = GridLayoutGroup.Constraint.FixedColumnCount;
        grid.constraintCount = columns;
        var fit = rect.gameObject.AddComponent<ContentSizeFitter>();
        fit.verticalFit = ContentSizeFitter.FitMode.PreferredSize;
    }

    static void Filled(Image image)
    {
        image.type = Image.Type.Filled;
        image.fillMethod = Image.FillMethod.Horizontal;
        image.fillOrigin = 0;
        image.fillAmount = 1;
    }

    [MenuItem("GameGiaoDuc/UI/Convert Existing Screens To Prefabs")]
    public static void Convert()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play Mode before conversion.");
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.path != "Assets/_Game/Scenes/LearningPath.unity")
            throw new InvalidOperationException("Open and save LearningPath scene first.");
        if (AssetDatabase.LoadAssetAtPath<LearningUiCatalog>(Folder + "/LearningUiCatalog.asset"))
            throw new InvalidOperationException(
                "Already converted. Edit existing prefabs; conversion never overwrites authored screens.");
        Directory.CreateDirectory(Folder);
        AssetDatabase.Refresh();
        catalog = ScriptableObject.CreateInstance<LearningUiCatalog>();
        var stale = GameObject.Find("Prefab layout migration");
        if (stale)
            UnityEngine.Object.DestroyImmediate(stale);
        var temp = new GameObject("Prefab layout migration");
        source = new PrefabLayoutSource { transform = temp.transform };
        source.theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        source.nodePrefab = AssetDatabase.LoadAssetAtPath<GameObject>(
            "Assets/_Game/Prefabs/UI/LevelNode.prefab").GetComponent<Button>();
        source.answerPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(
            "Assets/_Game/Prefabs/UI/AnswerButton.prefab").GetComponent<Button>();
        try
        {
            source.Initialize();
            var canvas = source.root.GetComponentInParent<Canvas>().gameObject;
            var sh = canvas.AddComponent<UiShell>();
            sh.body = source.body;
            sh.overlay = source.overlay;
            sh.status = source.root.GetComponentsInChildren<TextMeshProUGUI>(true).Last();
            sh.motion = source.root.GetComponentInChildren<Button>(true);
            catalog.shell = PrefabUtility.SaveAsPrefabAsset(
                canvas,
                Folder + "/LearningCanvas.prefab").GetComponent<UiShell>();
            source.Splash();
            catalog.splash = Screen("SplashScreen");
            source.Login("http://localhost:3100/api/v1", null);
            catalog.login = Screen("AuthScreen");
            source.Topics(new TopicsDto { topics = new[] { new TopicDto { title = "Tên chủ đề" } } }, null, null, null);
            var topic = source.body.GetComponentsInChildren<Image>(true).First(i => i.name == "Topic");
            catalog.topicCard = Save(topic.gameObject, "TopicCard");
            catalog.topics = Screen("TopicSelectScreen", false, s =>
            {
                ClearContent(s);
                Grid(s.content, new Vector2(580, 156), 2, 20);
                Empty(s);
            });
            source.Path(
                new PathDto { topic = new TopicDto { title = "Tên chủ đề" }, units = new UnitDto[0] },
                1,
                null,
                null,
                null,
                null);
            catalog.path = Screen("LearningPathScreen", false, s =>
            {
                ClearContent(s);
                s.progress = s.images.First(i => i.name == "Progress");
                s.progress.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Horizontal, 254);
                Filled(s.progress);
                Empty(s);
            });
            source.Detail(
                new PathLevelDto
                {
                    title = "Tên bài học",
                    description = "Mô tả mục tiêu bài học",
                    gameMode = "CLASSIC_QUIZ",
                    count = 10,
                    seconds = 15,
                    passPercent = 60,
                    isUnlocked = true,
                    available = true
                },
                null);
            catalog.detail = Screen("LevelDetailPanel", true);
            source.Question(
                new PathQuestionDto
                {
                    sequence = 1,
                    totalItems = 10,
                    text = "Nội dung câu hỏi từ API",
                    options = new OptionDto[0]
                },
                null,
                null);
            catalog.question = Screen("QuizGameplayScreen", false, s =>
            {
                s.timerFill = s.images.First(i => i.name == "Timer");
                Filled(s.timerFill);
                s.content = UiKit.Rect("Answers", s.transform, 0, 326, 1184, 180);
                Grid(s.content, new Vector2(584, 80), 2, 16);
            });
            source.Feedback(
                new PathFeedbackDto
                {
                    correct = true,
                    correctAnswer = "Đáp án đúng",
                    explanation = "Giải thích từ API"
                },
                null);
            catalog.feedback = Screen("FeedbackScreen");
            source.Results(
                new ResultDto { score = 100, correctUnits = 6, totalUnits = 10, accuracy = 60, stars = 1 },
                null,
                null,
                null,
                null,
                null);
            catalog.result = Screen(
                "ResultScreen",
                false,
                s => s.stars = s.images.Where(i => i.name == "Star").ToArray());
            source.History(
                new HistoryReply { results = new[] { new ResultDto { score = 100, totalUnits = 10 } } },
                null);
            var history = source.body.GetComponentsInChildren<Image>(true).First(i => i.name == "HistoryRow");
            catalog.historyRow = Save(history.gameObject, "HistoryRow");
            catalog.history = Screen("HistoryScreen", false, s =>
            {
                ClearContent(s);
                Grid(s.content, new Vector2(1160, 76), 1, 16);
                Empty(s);
            });
            source.ConfirmLeave(null);
            catalog.leave = Screen("ConfirmLeaveModal", true);
            source.Error("Thông báo lỗi từ API", null, null);
            catalog.error = Screen("ErrorModal", true);
            var header = UiKit.Rect("UnitHeaderRow", temp.transform, 0, 0, 818, 96);
            UiKit.Panel("Card", header, 0, 0, 818, 74, Color.white, source.theme.rounded);
            UiKit.Text(header, "CHƯƠNG / Tên chương", 24, 20, 770, 40, source.theme, 27, null, true);
            catalog.unitHeader = Save(header.gameObject, "UnitHeaderRow");
            var node = UiKit.Rect("LevelNodeRow", temp.transform, 0, 0, 300, 202);
            var button = UnityEngine.Object.Instantiate(source.nodePrefab, node);
            var br = (RectTransform)button.transform;
            br.pivot = new Vector2(0, 1);
            br.anchoredPosition = Vector2.zero;
            UiKit.Text(
                node,
                "Tên bài học",
                -100,
                102,
                300,
                56,
                source.theme,
                22,
                null,
                true).alignment = TextAlignmentOptions.Center;
            UiKit.Text(
                node,
                "Sẵn sàng học",
                -100,
                158,
                300,
                24,
                source.theme,
                17,
                source.theme.muted).alignment = TextAlignmentOptions.Center;
            var locks = UiKit.Rect("LockedIcon", button.transform, 0, 0, 96, 96);
            UiKit.Panel("Loop", locks, 31, 21, 34, 34, Color.white, source.theme.circle);
            UiKit.Panel("Hole", locks, 37, 27, 22, 24, source.theme.disabled, source.theme.circle);
            UiKit.Panel("Plate", locks, 25, 42, 46, 34, Color.white, source.theme.rounded);
            var pulse = UiKit.Panel(
                "CurrentPulse",
                button.transform,
                -10,
                -10,
                116,
                116,
                new Color(.15f, .6f, .4f, .16f),
                source.theme.circle);
            pulse.raycastTarget = false;
            pulse.gameObject.AddComponent<UiPulse>();
            pulse.transform.SetAsFirstSibling();
            var nb = Bind(node.gameObject);
            nb.emptyState = locks.gameObject;
            nb.progress = pulse;
            catalog.levelNode = Save(node.gameObject, "LevelNodeRow");
            AssetDatabase.CreateAsset(catalog, Folder + "/LearningUiCatalog.asset");
            EditorUtility.SetDirty(catalog);
            AssetDatabase.SaveAssets();
            var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
            view.ui = catalog;
            EditorUtility.SetDirty(view);
            var instance = (GameObject)PrefabUtility.InstantiatePrefab(catalog.shell.gameObject, view.transform);
            var preview = instance.GetComponent<UiShell>();
            var auth = (GameObject)PrefabUtility.InstantiatePrefab(catalog.login.gameObject, preview.body);
            auth.name = "AuthScreen (Edit prefab to customize)";
            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene);
            Debug.Log("UI_PREFAB_CONVERSION_COMPLETE");
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(temp);
        }
    }
}
