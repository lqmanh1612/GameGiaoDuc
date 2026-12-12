using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;

public static class LessonMilestoneAuthoring
{
    public const string Evidence = "production/qa/evidence/lesson-milestones/";
    public const string BuildRoot = "Builds/LessonMilestones20261124/";
    public const string PrefabPath = "Assets/_Game/Prefabs/UI/Screens/LessonMilestoneScreen.prefab";
    static LearningTheme theme;
    static TMP_FontAsset font;
    static Sprite rounded;
    static readonly Color Teal = new Color32(0, 145, 132, 255), Ink = new Color32(29, 55, 66, 255);

    static TextMeshProUGUI Label(
        Transform parent,
        string name,
        string text,
        float x,
        float y,
        float w,
        float h,
        int size,
        Color color,
        bool bold = false)
    {
        var t = UiKit.Text(parent, text, x, y, w, h, theme, size, color, bold);
        t.name = name;
        t.font = font;
        t.enableAutoSizing = false;
        t.fontSize = size;
        t.alignment = TextAlignmentOptions.Center;
        return t;
    }

    static Image Image(Transform p, string name, float x, float y, float w, float h, Color color, Sprite sprite)
    {
        var i = UiKit.Panel(name, p, x, y, w, h, color, sprite);
        i.raycastTarget = false;
        return i;
    }

    static UiScreen Create()
    {
        var root = UiKit.Rect("Lesson encouragement", null, 0, 0, 1184, 0);
        root.anchorMin = Vector2.zero;
        root.anchorMax = new Vector2(0, 1);
        var s = root.gameObject.AddComponent<UiScreen>();
        var m = root.gameObject.AddComponent<LessonMilestoneScreen>();
        m.count = Label(
            root,
            "Completed item count",
            "3 / 10 câu",
            864,
            0,
            320,
            30,
            17,
            new Color32(97, 119, 126, 255));
        Image(root, "Progress track", 0, 50, 1184, 12, new Color32(223, 234, 231, 255), rounded);
        m.progress = Image(root, "Lesson progress", 0, 50, 1184, 12, Teal, rounded);
        m.progress.type = UnityEngine.UI.Image.Type.Filled;
        m.progress.fillMethod = UnityEngine.UI.Image.FillMethod.Horizontal;
        m.progress.fillAmount = .3f;
        Image(root, "Soft mint halo", 452, 104, 280, 230, new Color32(239, 250, 245, 255), theme.circle);
        var owlRoot = UiKit.Rect("Owl companion", root, 442, 86, 300, 250);
        var owl = owlRoot.gameObject.AddComponent<OwlCompanion>();
        owl.question = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/OwlQuestion.png");
        owl.correct = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentPathCompanion.png");
        owl.encourage = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/OwlEncourage.png");
        owl.artwork = Image(owlRoot, "Artwork", 0, 0, 300, 250, Color.white, owl.correct);
        owl.artwork.type = UnityEngine.UI.Image.Type.Simple;
        owl.artwork.preserveAspect = true;
        owl.motionRoot = (RectTransform)owl.artwork.transform;
        owl.previewMood = OwlCompanion.Mood.Correct;
        owl.celebrationStars = new RectTransform[6];
        for (int i = 0; i < 6; i++)
        {
            float a = i * Mathf.PI / 3;
            var star = Image(
                owlRoot,
                "Celebration sparkle " + (i + 1),
                142 + Mathf.Cos(a) * 145,
                120 + Mathf.Sin(a) * 110,
                16,
                16,
                new Color32(249, 190, 41, 255),
                theme.star);
            star.type = UnityEngine.UI.Image.Type.Simple;
            star.preserveAspect = true;
            owl.celebrationStars[i] = (RectTransform)star.transform;
            star.gameObject.SetActive(false);
        }
        m.companion = owl;
        var badge = Image(root, "Three correct badge", 714, 108, 54, 54, new Color32(255, 222, 126, 255), theme.circle);
        m.streakBadge = badge.gameObject;
        Label(badge.transform, "Streak count", "3", 0, 0, 54, 54, 27, Ink, true);
        m.heading = Label(root, "Milestone heading", "3 câu đúng liên tiếp!", 80, 350, 1024, 52, 34, Teal, true);
        m.subtitle = Label(root, "Encouragement", "Bạn đang làm rất tốt!", 100, 414, 984, 46, 20, Ink);
        var dots = UiKit.Rect("Halfway progress dots", root, 452, 323, 280, 16);
        m.halfwayDots = dots.gameObject;
        m.dots = new Image[10];
        for (int i = 0; i < 10; i++)
            m.dots[i] = Image(dots, "Progress dot " + (i + 1), i * 28, 0, 14, 14, i < 5 ? Teal : m.empty, theme.circle);
        dots.gameObject.SetActive(false);
        var button = UiKit.Button(root, "Tiếp tục", 392, 492, 400, 54, theme, null, Teal);
        button.name = "Continue";
        button.image.raycastTarget = true;
        button.image.sprite = rounded;
        var shadow = button.gameObject.AddComponent<Shadow>();
        shadow.effectColor = new Color32(0, 104, 95, 255);
        shadow.effectDistance = new Vector2(0, -4);
        var text = button.GetComponentInChildren<TextMeshProUGUI>();
        text.font = font;
        text.enableAutoSizing = false;
        text.fontSize = 21;
        s.texts = new[] { m.heading, m.subtitle, m.count };
        s.buttons = new[] { button };
        s.inputs = new TMP_InputField[0];
        s.scrolls = new ScrollRect[0];
        s.images = new Image[0];
        s.stars = new Image[0];
        s.progress = m.progress;
        return s;
    }

    [MenuItem("GameGiaoDuc/UI/Add Lesson Encouragement")]
    public static void Apply()
    {
        if (EditorApplication.isPlayingOrWillChangePlaymode)
            throw new InvalidOperationException("Stop Play before authoring.");
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.path != "Assets/_Game/Scenes/LearningPath.unity" || scene.isDirty)
            throw new InvalidOperationException("Open saved LearningPath; preserve unsaved artist work.");
        Directory.CreateDirectory(Evidence + "backups");
        var backup = Evidence + "backups/LearningPath.before.unity";
        if (!File.Exists(backup))
            File.Copy(scene.path, backup);
        theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>("Assets/_Game/UI/Fonts/StudentWebSans.asset");
        rounded = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentCardRounded.png");
        // Existing assets and artist edits are preserved on repeated authoring.
        if (!File.Exists(PrefabPath))
        {
            var root = Create();
            try
            {
                PrefabUtility.SaveAsPrefabAsset(root.gameObject, PrefabPath);
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(root.gameObject);
            }
        }
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        view.ui.milestone = AssetDatabase.LoadAssetAtPath<UiScreen>(PrefabPath);
        EditorUtility.SetDirty(view.ui);
        var screens = view.GetComponent<LearningSceneScreens>();
        if (!screens.bindings.Any(b => b.key == "milestone"))
        {
            var instance = ((GameObject)PrefabUtility.InstantiatePrefab(
                view.ui.milestone.gameObject,
                view.GetComponentInChildren<UiShell>(true).body)).GetComponent<UiScreen>();
            instance.name = "milestone — Lesson encouragement";
            instance.gameObject.SetActive(false);
            screens.bindings.Add(new LearningSceneScreens.Binding
            {
                key = "milestone",
                template = view.ui.milestone,
                instance = instance
            });
            EditorUtility.SetDirty(screens);
        }
        EditorSceneManager.MarkSceneDirty(scene);
        EditorSceneManager.SaveScene(scene);
        AssetDatabase.SaveAssets();
        File.WriteAllText(Evidence + "authored.txt", "PASS prefab and inactive scene root; existing UI preserved.\n");
    }
}
