using System;
using System.IO;
using System.Linq;
using System.Reflection;
using GameGiaoDuc.Learning;
using GameGiaoDuc.MonsterBrawl;
using GameGiaoDuc.KnowledgeDefense;
using GameGiaoDuc.Slice;
using TMPro;
using UnityEngine;
using UnityEngine.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine.SceneManagement;

public static class HierarchyAuthoring
{
    const string Evidence = "production/qa/evidence/hierarchy-authoring";
    const BindingFlags Private = BindingFlags.NonPublic | BindingFlags.Instance;

    static object Field(object target, string name) => target.GetType().GetField(name, Private).GetValue(target);

    static void Set(
        object target,
        string name,
        object value) => target.GetType().GetField(name, Private).SetValue(target, value);

    static void Call(
        object target,
        string name,
        params object[] args) => target.GetType().GetMethod(name, Private).Invoke(target, args);

    static void Property(
        object target,
        string name,
        object value) => target.GetType().GetProperty(name).SetValue(target, value);

    static void Check(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }

    static void Backup(Scene scene)
    {
        Directory.CreateDirectory(Evidence + "/backups");
        string prefix = Evidence + "/backups/" + scene.name;
        if (!File.Exists(prefix + "-disk-before.unity"))
            File.Copy(scene.path, prefix + "-disk-before.unity");
        if (scene.isDirty)
            EditorSceneManager.SaveScene(scene);
        if (!File.Exists(prefix + "-editor-before.unity"))
            File.Copy(scene.path, prefix + "-editor-before.unity");
    }

    [MenuItem("GameGiaoDuc/UI/Hierarchy Authoring/Convert Current Project")]
    public static void Convert()
    {
        Check(!Application.isPlaying, "Stop Play before authoring.");
        var original = SceneManager.GetActiveScene().path;
        for (int i = 0; i < SceneManager.sceneCount; i++)
            Backup(SceneManager.GetSceneAt(i));
        try
        {
            EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
            Learning();
            Save();
            EditorSceneManager.OpenScene("Assets/_Game/Scenes/KnowledgeDefensePrototype.unity");
            Arcade(UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>());
            Save();
            EditorSceneManager.OpenScene("Assets/_Game/Scenes/MonsterBrawlPrototype.unity");
            Arcade(UnityEngine.Object.FindFirstObjectByType<MonsterBrawlScreen>());
            Save();
            AssetDatabase.SaveAssets();
            File.WriteAllText(
                Evidence + "/conversion.txt",
                "Authored LearningPath, KnowledgeDefensePrototype, MonsterBrawlPrototype\n"
                    + DateTime.UtcNow.ToString("o"));
            Debug.Log("HIERARCHY_AUTHORING_CONVERTED");
        }
        finally
        {
            EditorSceneManager.OpenScene(original);
        }
    }

    static void Save()
    {
        var scene = SceneManager.GetActiveScene();
        EditorSceneManager.MarkSceneDirty(scene);
        EditorSceneManager.SaveScene(scene);
        var lines = scene.GetRootGameObjects().SelectMany(root => root.GetComponentsInChildren<Transform>(true)).Select(t =>
        {
            string path = t.name;
            for (var parent = t.parent; parent; parent = parent.parent)
                path = parent.name + "/" + path;
            return (t.gameObject.activeSelf ? "[active] " : "[inactive] ") + path;
        });
        File.WriteAllLines(Evidence + "/" + scene.name + "-hierarchy.txt", lines);
    }

    static void Learning()
    {
        Backup(SceneManager.GetActiveScene());
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var shell = view.GetComponentInChildren<UiShell>(true);
        Check(shell, "Canvas missing; preserve scene and repair explicitly.");
        var screens = view.GetComponent<LearningSceneScreens>();
        if (!screens)
            screens = view.gameObject.AddComponent<LearningSceneScreens>();
        var ui = view.ui;
        Action<string, UiScreen, bool> add = (key, template, modal) =>
        {
            if (!template)
                return;
            if (screens.bindings.Any(b => b.key == key && b.template == template))
                return;
            var parent = modal ? shell.overlay : shell.body;
            var reuse = parent.GetComponentsInChildren<UiScreen>(true).FirstOrDefault(s => PrefabUtility.GetCorrespondingObjectFromSource(s) == template
                && !screens.bindings.Any(b => b.instance == s));
            // A separate classrooms instance must not reuse the Topics instance.
            var instance = reuse
                ? reuse
                : ((GameObject)PrefabUtility.InstantiatePrefab(template.gameObject, parent)).GetComponent<UiScreen>();
            if (!reuse)
                instance.name = key + " — " + template.name;
            instance.gameObject.SetActive(false);
            screens.bindings.Add(new LearningSceneScreens.Binding
            {
                key = key,
                template = template,
                instance = instance
            });
        };
        add("splash", ui.splash, false);
        add("login", ui.login, false);
        add("topics", ui.topics, false);
        add("classrooms", ui.topics, false);
        add("path", ui.path, false);
        add("question", ui.question, false);
        add("question", ui.trueFalse, false);
        add("board", ui.matching, false);
        add("feedback", ui.feedback, false);
        add("feedback", ui.matchingFeedback, false);
        add("result", ui.result, false);
        add("history", ui.history, false);
        add("milestone", ui.milestone, false);
        foreach (var template in new[] { ui.detail, ui.leave, ui.error })
            add("modal", template, true);
        var login = screens.Get("login", ui.login);
        var loginControls = login.GetComponent<LearningSceneControls>();
        if (!loginControls)
            loginControls = login.gameObject.AddComponent<LearningSceneControls>();
        if (!loginControls.register)
            loginControls.register = UiKit.Button(
                login.transform,
                "Đăng ký học sinh",
                920,
                260,
                264,
                50,
                view.theme,
                null);
        var topics = screens.Get("topics", ui.topics);
        var tc = topics.GetComponent<LearningSceneControls>();
        if (!tc)
            tc = topics.gameObject.AddComponent<LearningSceneControls>();
        if (!tc.switchSection)
            tc.switchSection = UiKit.Button(topics.transform, "Lớp của tôi", 588, 0, 240, 48, view.theme, null);
        var classrooms = screens.Get("classrooms", ui.topics);
        var cc = classrooms.GetComponent<LearningSceneControls>();
        if (!cc)
            cc = classrooms.gameObject.AddComponent<LearningSceneControls>();
        if (!cc.joinCode)
        {
            classrooms.Text(0, "Lớp của tôi");
            classrooms.texts[0].rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Horizontal, 560);
            cc.switchSection = UiKit.Button(classrooms.transform, "Giáo trình", 588, 0, 240, 48, view.theme, null);
            cc.joinCode = UiKit.Input(classrooms.transform, "Nhập mã lớp", 0, 62, 324, view.theme);
            cc.joinCode.characterLimit = 10;
            cc.join = UiKit.Button(classrooms.transform, "Tham gia lớp", 340, 62, 220, 52, view.theme, null);
            cc.joinHint = UiKit.Text(
                classrooms.transform,
                "Mã lớp do giáo viên chia sẻ.",
                588,
                70,
                575,
                52,
                view.theme,
                21,
                view.theme.muted);
            var scroll = (RectTransform)classrooms.scrolls[0].transform;
            scroll.anchoredPosition = new Vector2(scroll.anchoredPosition.x, -142);
            scroll.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, 414);
            classrooms.scrolls[0].viewport.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, 414);
            classrooms.emptyState.GetComponent<TextMeshProUGUI>().text = "Bạn chưa tham gia lớp nào.";
        }
        if (!shell.body.GetComponent<CanvasGroup>())
            shell.body.gameObject.AddComponent<CanvasGroup>();
        login.gameObject.SetActive(true);
        shell.overlay.gameObject.SetActive(false);
        EditorUtility.SetDirty(screens);
        EditorUtility.SetDirty(loginControls);
        EditorUtility.SetDirty(tc);
        EditorUtility.SetDirty(cc);
    }

    static RectTransform Panel(AuthoredUiLayout layout, string key, bool brawl)
    {
        var found = layout.screens.Find(s => s.key == key);
        if (found != null)
            return found.panel;
        var image = UiKit.Panel(
            key,
            layout.root,
            brawl ? 871 : 819,
            139 - (brawl ? 0 : 6),
            brawl ? 377 : 427,
            brawl ? 497 : 535,
            Color.white);
        layout.screens.Add(new AuthoredUiLayout.Screen { key = key, panel = image.rectTransform });
        return image.rectTransform;
    }

    static void Arcade(MonoBehaviour screen)
    {
        Backup(SceneManager.GetActiveScene());
        bool brawl = screen is MonsterBrawlScreen;
        var existing = (AuthoredUiLayout)screen.GetType().GetField("authored").GetValue(screen);
        if (existing)
        {
            Debug.Log("Preserved existing authored " + screen.name);
            return;
        }
        var theme = (LearningTheme)screen.GetType().GetField("theme").GetValue(screen);
        var go = new GameObject(
            brawl ? "Monster Brawl UI" : "Knowledge Defense UI",
            typeof(Canvas),
            typeof(CanvasScaler),
            typeof(GraphicRaycaster));
        go.transform.SetParent(screen.transform, false);
        go.GetComponent<Canvas>().renderMode = RenderMode.ScreenSpaceOverlay;
        var scaler = go.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1280, 720);
        scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.Expand;
        var layout = go.AddComponent<AuthoredUiLayout>();
        layout.authoring = true;
        screen.GetType().GetField("authored").SetValue(screen, layout);
        var root = UiKit.Rect(brawl ? "Arena and controls" : "Game", go.transform, 0, 0, 1280, 720);
        root.anchorMin = root.anchorMax = root.pivot = new Vector2(.5f, .5f);
        root.anchoredPosition = Vector2.zero;
        layout.root = root;
        Set(screen, "root", root);
        ConfigureSample(screen);
        layout.BeginPass();
        Call(screen, brawl ? "BuildShell" : "DrawShell");
        string[] phases = brawl ? Enum.GetNames(typeof(BrawlPhase)) : Enum.GetNames(typeof(DefensePhase));
        foreach (string phase in phases.Concat(new[] { "Loading", "Error" }))
            Panel(layout, phase, brawl);
        foreach (string phase in phases)
            DrawPhase(screen, phase);
        if (!brawl)
        {
            ConfigureSample(screen);
            var run = (DefenseRun)Field(screen, "run");
            Property(run, "Phase", DefensePhase.Build);
            run.Place(0, 0);
            Set(screen, "selectedPad", 0);
            Call(screen, "Show");
        }
        foreach (string key in new[] { "Loading", "Error" })
        {
            Set(screen, brawl ? "sidebar" : "controls", layout.Show(key));
            Call(
                screen,
                brawl ? "Head" : "Heading",
                key == "Loading" ? "Đang mở bộ câu hỏi" : "Chưa mở được bộ",
                "Bộ câu hỏi được lấy từ lớp của bạn.");
            if (key == "Error")
                Call(screen, "Primary", "Thử lại", null);
        }
        ConfigureSample(screen);
        DrawPhase(screen, "Welcome");
        foreach (var text in go.GetComponentsInChildren<TextMeshProUGUI>(true))
            if (text.name == "Text" && text.text.Length > 0)
                text.name = "Text — " + text.text.Replace('\n', ' ').Substring(0, Math.Min(35, text.text.Length));
        var enemies = (Image[])Field(screen, "enemies");
        for (int i = 0; i < enemies.Length; i++)
            enemies[i].name = "Enemy_" + (i + 1).ToString("00");
        if (brawl)
        {
            var crystals = (Image[])Field(screen, "crystals");
            for (int i = 0; i < crystals.Length; i++)
                crystals[i].name = "Crystal_" + (i + 1).ToString("00");
            ((Image)Field(screen, "player")).name = "Player";
        }
        layout.authoring = false;
        EditorUtility.SetDirty(screen);
        EditorUtility.SetDirty(layout);
        string folder = "Assets/_Game/Prefabs/UI/Arcade";
        Directory.CreateDirectory(folder);
        PrefabUtility.SaveAsPrefabAssetAndConnect(
            go,
            folder + "/" + (brawl ? "MonsterBrawlUI" : "KnowledgeDefenseUI") + ".prefab",
            InteractionMode.AutomatedAction);
    }

    static void ConfigureSample(MonoBehaviour screen)
    {
        var sample = (TextAsset)screen.GetType().GetField("sample").GetValue(screen);
        if (screen is MonsterBrawlScreen)
        {
            var data = JsonUtility.FromJson<BrawlContent>(sample.text);
            data.questions[0].choices = new[] { "A", "B", "C", "D" };
            Set(screen, "content", data);
            Set(screen, "run", new BrawlRun(data));
        }
        else
        {
            var data = JsonUtility.FromJson<DefenseContent>(sample.text);
            data.questions[0].choices = new[] { "A", "B", "C", "D" };
            Set(screen, "content", data);
            Set(screen, "run", new DefenseRun(data));
            Set(screen, "selectedPad", -1);
            Set(screen, "selectedType", 0);
            Set(screen, "buildNotice", "");
        }
    }

    static void DrawPhase(MonoBehaviour screen, string phase)
    {
        var run = Field(screen, "run");
        bool feedback = phase == "Feedback";
        Property(run, "Answered", feedback ? 1 : 0);
        Property(
            run,
            "Phase",
            Enum.Parse(screen is MonsterBrawlScreen ? typeof(BrawlPhase) : typeof(DefensePhase), phase));
        Call(screen, screen is MonsterBrawlScreen ? "ShowPhase" : "Show");
    }

    [MenuItem("GameGiaoDuc/UI/Hierarchy Authoring/Check Current Arcade Bindings")]
    public static void CheckArcade()
    {
        var screen = (MonoBehaviour)UnityEngine.Object.FindFirstObjectByType<MonsterBrawlScreen>();
        if (!screen)
            screen = UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>();
        Check(screen, "Open an arcade scene first.");
        var layout = (AuthoredUiLayout)screen.GetType().GetField("authored").GetValue(screen);
        Check(layout && !layout.authoring, "Missing authored layout.");
        int before = layout.GetComponentsInChildren<RectTransform>(true).Length;
        if (!Application.isPlaying)
        {
            Set(screen, "root", layout.root);
            layout.BeginPass();
            ConfigureSample(screen);
            Call(screen, screen is MonsterBrawlScreen ? "BuildShell" : "DrawShell");
        }
        var label = layout.GetComponentsInChildren<TextMeshProUGUI>(true).First(t => t.transform.parent == layout.root);
        var position = label.rectTransform.anchoredPosition;
        label.rectTransform.anchoredPosition = position + Vector2.one;
        foreach (string phase in screen is MonsterBrawlScreen
            ? Enum.GetNames(typeof(BrawlPhase))
            : Enum.GetNames(typeof(DefensePhase)))
            DrawPhase(screen, phase);
        if (screen is KnowledgeDefenseScreen)
        {
            ConfigureSample(screen);
            var run = (DefenseRun)Field(screen, "run");
            Property(run, "Phase", DefensePhase.Build);
            run.Place(0, 0);
            Set(screen, "selectedPad", 0);
            Call(screen, "Show");
        }
        Check(before == layout.GetComponentsInChildren<RectTransform>(true).Length, "Runtime created UI objects.");
        Check(label.rectTransform.anchoredPosition == position + Vector2.one, "Authored position overwritten.");
        label.rectTransform.anchoredPosition = position;
        ConfigureSample(screen);
        DrawPhase(screen, "Welcome");
        var welcome = layout.screens.Find(s => s.key == "Welcome").panel;
        var decoration = new GameObject("QA Artist Decoration", typeof(RectTransform));
        decoration.transform.SetParent(welcome, false);
        DrawPhase(screen, "Welcome");
        Check(decoration.activeSelf, "Unbound artist decoration was hidden.");
        UnityEngine.Object.DestroyImmediate(decoration);
        var start = welcome.GetComponentsInChildren<Button>().First(b => b.isActiveAndEnabled &&
         (!(screen is KnowledgeDefenseScreen) || b.GetComponentInChildren<TextMeshProUGUI>().text == "Vào trận →"));
        start.onClick.Invoke();
        Check(
            Field(screen, "run").GetType().GetProperty("Phase").GetValue(Field(screen, "run")).ToString() == "Quiz",
            "Start button not bound.");
        int correct = screen is MonsterBrawlScreen
            ? ((BrawlRun)Field(screen, "run")).Question.answer
            : ((DefenseRun)Field(screen, "run")).Question.answer;
        var quiz = layout.screens.Find(s => s.key == "Quiz").panel;
        quiz.GetComponentsInChildren<Button>().Where(b => b.isActiveAndEnabled).ToArray()[correct].onClick.Invoke();
        Check(
            Field(screen, "run").GetType().GetProperty("Phase").GetValue(Field(screen, "run")).ToString() == "Feedback",
            "Answer button not bound.");
        layout.screens.Find(s => s.key == "Feedback").panel.GetComponentsInChildren<Button>()
            .First(b => b.isActiveAndEnabled).onClick.Invoke();
        Check(
            Field(screen, "run").GetType().GetProperty("Phase").GetValue(Field(screen, "run")).ToString() != "Feedback",
            "Continue button not bound.");
        ConfigureSample(screen);
        DrawPhase(screen, "Welcome");
        Directory.CreateDirectory(Evidence);
        File.WriteAllText(
            Evidence + "/" + screen.GetType().Name + "-" + (Application.isPlaying ? "play" : "edit") + ".txt",
            "PASS all phases, stable UI node count="
                + before
                + ", Inspector position preserved\n"
                + DateTime.UtcNow.ToString("o"));
        Debug.Log("HIERARCHY_BINDINGS_PASS " + screen.GetType().Name + " nodes=" + before);
    }

    [MenuItem("GameGiaoDuc/UI/Hierarchy Authoring/Check Learning Path In Play")]
    public static void CheckLearning()
    {
        Check(Application.isPlaying, "Enter Play first.");
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        Check(view, "Open LearningPath.");
        var controller = view.GetComponent<LearningPathController>();
        controller.StopAllCoroutines();
        controller.enabled = false;
        var bindings = view.GetComponent<LearningSceneScreens>();
        Check(
            bindings.bindings.Count(b => !b.key.StartsWith("student-")) == (view.ui.home ? 16 : 15)
                + (view.ui.milestone ? 1 : 0),
            "Unexpected screen/modal binding count.");
        var originals = bindings.bindings.Select(b => b.instance.GetInstanceID()).ToArray();
        view.Login("http://localhost:3100/api/v1", (a, b, c) => { });
        view.Login("http://localhost:3100/api/v1", (a, b, c) => { });
        view.Topics(
            new TopicsDto { topics = new[] { new TopicDto { id = "preview", title = "Preview topic" } } },
            t => { },
            () => { },
            () => { },
            () => { });
        view.Classrooms(
            new ClassroomsDto { classrooms = new ClassroomDto[0] },
            c => { },
            c => { },
            () => { },
            () => { },
            () => { },
            null);
        view.Classrooms(
            new ClassroomsDto { classrooms = new[] { new ClassroomDto { id = "preview", name = "Preview class" } } },
            c => { },
            c => { },
            () => { },
            () => { },
            () => { },
            "Preview error");
        var question = new PathQuestionDto
        {
            sequence = 1,
            totalItems = 10,
            text = "Preview API question",
            allowedSeconds = 15,
            options = new[] { new OptionDto { id = "a", text = "A" }, new OptionDto { id = "b", text = "B" } }
        };
        view.Question(question, a => { }, () => { });
        view.Feedback(
            new PathFeedbackDto { correct = true, correctAnswer = "A", explanation = "Preview explanation" },
            () => { });
        view.Question(question, a => { }, () => { });
        var board = new PathQuestionDto
        {
            sequence = 1,
            totalItems = 5,
            text = "Preview board",
            allowedSeconds = 45,
            left = new[] { new MatchingCardDto { id = "l", text = "Left" } },
            right = new[] { new MatchingCardDto { id = "r", text = "Right" } }
        };
        view.Board(board, p => { }, () => { });
        view.SelectBoardPair("l", "r");
        Check(view.BoardPairs().Length == 1, "Matching pair not bound.");
        view.Board(board, p => { }, () => { });
        Check(view.BoardPairs().Length == 0, "Reused matching board retained pairs.");
        view.Error("Preview error", () => { }, () => { });
        view.CloseModal();
        view.Error("Preview retry", () => { }, () => { });
        view.CloseModal();
        Check(
            originals.SequenceEqual(bindings.bindings.Select(b => b.instance.GetInstanceID())),
            "Authored screen roots replaced.");
        Check(bindings.bindings.All(b => b.instance), "Authored screen root destroyed.");
        UiPrefabChecks.Validate();
        view.Busy(false);
        view.Login("http://localhost:3100/api/v1", (a, b, c) => { });
        Directory.CreateDirectory(Evidence);
        File.WriteAllText(
            Evidence + "/LearningPath-play.txt",
            "PASS authored roots="
                + bindings.bindings.Count
                + ", repeated login/class/quiz/matching/error bindings\n"
                + DateTime.UtcNow.ToString("o"));
        Debug.Log("HIERARCHY_LEARNING_PASS");
    }
}
