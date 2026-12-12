using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;

// Explicit Editor authoring. No player code creates these static layouts.
public static class OwlLessonAuthoring
{
    public const string Evidence = "production/qa/evidence/owl-lesson-ui/", BuildRoot = "Builds/OwlLesson20261124/";
    static LearningTheme theme;
    static TMP_FontAsset font;
    static Sprite rounded, question, happy, encourage;
    static readonly Color Ink = C(29, 55, 66),
        Muted = C(97, 119, 126),
        Teal = C(0, 145, 132),
        Mint = C(231, 249, 241),
        Border = C(209, 230, 223),
        Gold = C(249, 190, 41);

    static Color C(byte r, byte g, byte b) => new Color32(r, g, b, 255);

    static void Rect(Component c, float x, float y, float w, float h)
    {
        var r = (RectTransform)c.transform;
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, h);
    }

    static void Root(UiScreen s)
    {
        var r = (RectTransform)s.transform;
        r.anchorMin = Vector2.zero;
        r.anchorMax = new Vector2(0, 1);
        r.pivot = new Vector2(0, 1);
        r.anchoredPosition = Vector2.zero;
        r.sizeDelta = new Vector2(1184, 0);
    }

    static Image Panel(Transform p, string name, float x, float y, float w, float h, Color color, Sprite sprite = null)
    {
        var found = p.Find(name);
        var i = found ? found.GetComponent<Image>() : UiKit.Panel(name, p, x, y, w, h, color, sprite ?? rounded);
        i.gameObject.SetActive(true);
        Rect(i, x, y, w, h);
        i.sprite = sprite ?? rounded;
        i.type = sprite ? Image.Type.Simple : Image.Type.Sliced;
        i.color = color;
        i.raycastTarget = false;
        return i;
    }

    static void Text(
        TextMeshProUGUI t,
        Transform p,
        string value,
        float x,
        float y,
        float w,
        float h,
        int size,
        Color color,
        bool bold = false,
        bool center = false)
    {
        if (t.transform.parent != p)
            t.transform.SetParent(p, false);
        t.gameObject.SetActive(true);
        Rect(t, x, y, w, h);
        t.text = value;
        t.font = font;
        t.fontSize = size;
        t.enableAutoSizing = false;
        t.fontStyle = bold ? FontStyles.Bold : FontStyles.Normal;
        t.color = color;
        t.alignment = center ? TextAlignmentOptions.Center : TextAlignmentOptions.TopLeft;
        t.textWrappingMode = TextWrappingModes.Normal;
        t.overflowMode = TextOverflowModes.Overflow;
        t.raycastTarget = false;
        t.characterSpacing = t.wordSpacing = t.lineSpacing = 0;
    }

    static TextMeshProUGUI Label(
        Transform p,
        string name,
        string value,
        float x,
        float y,
        float w,
        float h,
        int size,
        Color color,
        bool bold = false,
        bool center = false)
    {
        var found = p.Find(name);
        var t = found
            ? found.GetComponent<TextMeshProUGUI>()
            : UiKit.Text(p, value, x, y, w, h, theme, size, color, bold);
        t.name = name;
        Text(t, p, value, x, y, w, h, size, color, bold, center);
        return t;
    }

    static void Edge(Image i)
    {
        var o = i.GetComponent<Outline>();
        if (!o)
            o = i.gameObject.AddComponent<Outline>();
        o.effectColor = Border;
        o.effectDistance = new Vector2(1, -1);
    }

    static void Button(Button b, Transform p, string label, float x, float y, float w, float h, bool primary = true)
    {
        if (b.transform.parent != p)
            b.transform.SetParent(p, false);
        b.gameObject.SetActive(true);
        Rect(b, x, y, w, h);
        b.image.sprite = rounded;
        b.image.type = Image.Type.Sliced;
        b.image.color = primary ? Teal : Color.clear;
        var shadow = b.GetComponents<Shadow>().FirstOrDefault(s => !(s is Outline));
        if (primary)
        {
            if (!shadow)
                shadow = b.gameObject.AddComponent<Shadow>();
            shadow.effectColor = C(0, 104, 95);
            shadow.effectDistance = new Vector2(0, -4);
        }
        else if (shadow)
            UnityEngine.Object.DestroyImmediate(shadow);
        Text(
            b.GetComponentInChildren<TextMeshProUGUI>(true),
            b.transform,
            label,
            12,
            0,
            w - 24,
            h,
            primary ? 20 : 15,
            primary ? Color.white : Muted,
            true,
            true);
    }

    static void Hide(UiScreen s)
    {
        foreach (Transform c in s.transform)
            c.gameObject.SetActive(false);
        Root(s);
    }

    static LessonVisuals Visuals(UiScreen s, float x, float y, float w, float h, OwlCompanion.Mood mood)
    {
        var root = s.transform.Find("Owl companion");
        if (!root)
            root = UiKit.Rect("Owl companion", s.transform, x, y, w, h);
        root.gameObject.SetActive(true);
        Rect(root.GetComponent<RectTransform>(), x, y, w, h);
        var art = Panel(
            root,
            "Artwork",
            0,
            0,
            w,
            h,
            Color.white,
            mood == OwlCompanion.Mood.Question ? question : mood == OwlCompanion.Mood.Correct ? happy : encourage);
        art.preserveAspect = true;
        var owl = root.GetComponent<OwlCompanion>();
        if (!owl)
            owl = root.gameObject.AddComponent<OwlCompanion>();
        owl.artwork = art;
        owl.motionRoot = (RectTransform)art.transform;
        owl.question = question;
        owl.correct = happy;
        owl.encourage = encourage;
        owl.previewMood = mood;
        owl.celebrationStars = new RectTransform[6];
        for (int i = 0; i < 6; i++)
        {
            float angle = i * Mathf.PI / 3;
            var star = Panel(
                root,
                "Celebration star " + i,
                w / 2 + Mathf.Cos(angle) * w * .46f - 7,
                h / 2 + Mathf.Sin(angle) * h * .42f - 7,
                14,
                14,
                Gold,
                theme.star);
            star.preserveAspect = true;
            owl.celebrationStars[i] = (RectTransform)star.transform;
            star.gameObject.SetActive(false);
        }
        owl.Show(mood);
        var visuals = s.GetComponent<LessonVisuals>();
        if (!visuals)
            visuals = s.gameObject.AddComponent<LessonVisuals>();
        visuals.companion = owl;
        return visuals;
    }

    static void ScrollText(UiScreen s, Transform p, TextMeshProUGUI text, float x, float y, float w, float h, int size)
    {
        ScrollRect scroll = s.scrolls != null && s.scrolls.Length > 0 ? s.scrolls[0] : null;
        if (!scroll)
        {
            RectTransform content;
            scroll = UiKit.Scroll(p, x, y, w, h, h, out content);
            s.scrolls = new[] { scroll };
        }
        if (scroll.transform.parent != p)
            scroll.transform.SetParent(p, false);
        scroll.gameObject.SetActive(true);
        Rect(scroll, x, y, w, h);
        Rect(scroll.viewport, 0, 0, w, h);
        Rect(scroll.content, 0, 0, w, h);
        scroll.vertical = true;
        scroll.horizontal = false;
        scroll.scrollSensitivity = 32;
        Text(text, scroll.content, text.text, 0, 0, w, h, size, Ink);
        text.alignment = TextAlignmentOptions.MidlineLeft;
    }

    static void Question(UiScreen s)
    {
        Hide(s);
        var visuals = Visuals(s, 66, 102, 225, 210, OwlCompanion.Mood.Question);
        Text(s.texts[0], s.transform, "Câu 1 / 10", 0, 0, 360, 32, 22, Ink, true);
        Text(s.texts[1], s.transform, "Điểm 0 · Chuỗi đúng 0", 400, 5, 610, 28, 15, Muted, false, true);
        Button(s.buttons[0], s.transform, "Rời bài", 1050, 0, 134, 40, false);
        Panel(s.transform, "Lesson progress track", 0, 50, 1184, 12, Border);
        var progress = Panel(s.transform, "Lesson progress", 0, 50, 1184, 12, Teal);
        progress.type = Image.Type.Filled;
        progress.fillMethod = Image.FillMethod.Horizontal;
        progress.fillAmount = 0;
        visuals.lessonProgress = progress;
        Text(s.texts[2], s.transform, "Còn 15 giây", 900, 75, 284, 25, 15, Muted, false, true);
        if (s.timerFill.transform.parent != s.transform)
            s.timerFill.transform.SetParent(s.transform, false);
        s.timerFill.gameObject.SetActive(true);
        Rect(s.timerFill, 900, 103, 284, 6);
        s.timerFill.transform.SetAsLastSibling();
        var bubble = Panel(s.transform, "Question speech card", 318, 120, 866, 198, Color.white);
        Edge(bubble);
        Panel(
            s.transform,
            "Speech tail",
            308,
            183,
            24,
            24,
            Color.white).transform.localRotation = Quaternion.Euler(0, 0, 45);
        ScrollText(s, bubble.transform, s.texts[3], 24, 20, 818, 158, 26);
        Label(s.transform, "Owl question caption", "Cùng suy nghĩ nhé!", 50, 315, 260, 26, 15, Teal, true, true);
        s.content.gameObject.SetActive(true);
        if (s.content.parent != s.transform)
            s.content.SetParent(s.transform, false);
        Rect(s.content, 0, 360, 1184, 172);
        var grid = s.content.GetComponent<GridLayoutGroup>();
        if (!grid)
            grid = s.content.gameObject.AddComponent<GridLayoutGroup>();
        grid.cellSize = new Vector2(582, 72);
        grid.spacing = new Vector2(20, 14);
        grid.constraint = GridLayoutGroup.Constraint.FixedColumnCount;
        grid.constraintCount = 2;
        grid.padding = new RectOffset();
        grid.childAlignment = TextAnchor.UpperLeft;
        Label(s.transform, "Answer guidance", "Chọn đáp án bạn cho là đúng.", 0, 539, 1184, 22, 14, Muted, false, true);
    }

    static void Feedback(UiScreen s, bool matching)
    {
        Hide(s);
        var visuals = Visuals(s, 62, 70, 254, 254, OwlCompanion.Mood.Correct);
        Text(s.texts[0], s.transform, "Đúng rồi!", 356, 38, 784, 48, 34, Teal, true);
        var bubble = Panel(s.transform, "Explanation card", 356, 102, 784, 225, Color.white);
        Edge(bubble);
        Text(s.texts[1], bubble.transform, "Đáp án đúng", 24, 16, 736, 42, 22, Ink, true);
        ScrollText(s, bubble.transform, s.texts[2], 24, 16, 736, 193, 18);
        visuals.explanationScroll = s.scrolls[0];
        visuals.explanation = s.texts[2];
        visuals.answerHeading = s.texts[1];
        Text(s.texts[1], s.scrolls[0].content, "Đáp án đúng", 0, 0, 736, 42, 22, Ink, true);
        Rect(s.texts[2], 0, 54, 736, 139);
        visuals.subtitle = Label(
            s.transform,
            "Encouragement",
            "Giỏi lắm, mình tiếp tục nhé!",
            40,
            340,
            300,
            50,
            16,
            Teal,
            true,
            true);
        var footer = Panel(s.transform, "Feedback summary", 0, 418, 1184, 126, Mint);
        visuals.feedbackSurface = footer;
        for (int i = 0; i < 3; i++)
        {
            var card = Panel(footer.transform, "Bonus card " + i, 22 + i * 190, 15, 174, 94, Color.white);
            var value = i == 0 ? s.texts[3] : Label(card.transform, "Value", "+0", 0, 12, 174, 42, 28, Ink, true, true);
            if (i == 0)
            {
                Text(value, card.transform, "+150", 0, 12, 174, 42, 28, Ink, true, true);
                visuals.pointsValue = value;
            }
            else if (i == 1)
                visuals.speedValue = value;
            else
                visuals.comboValue = value;
            Label(
                card.transform,
                "Label",
                i == 0
                    ? "ĐIỂM"
                    : i == 1 ? (matching ? "TỐC ĐỘ / CẶP" : "TỐC ĐỘ") : (matching ? "COMBO / CẶP" : "COMBO"),
                0,
                58,
                174,
                23,
                12,
                Muted,
                true,
                true);
        }
        Button(s.buttons[0], footer.transform, "Tiếp tục", 832, 34, 326, 56);
    }

    static void Result(UiScreen s)
    {
        Hide(s);
        var visuals = Visuals(s, 498, 0, 188, 166, OwlCompanion.Mood.Correct);
        Text(s.texts[0], s.transform, "Hoàn thành bài học!", 192, 170, 800, 44, 32, Teal, true, true);
        visuals.subtitle = Label(
            s.transform,
            "Result encouragement",
            "Bạn đã làm rất tốt!",
            192,
            218,
            800,
            30,
            17,
            Muted,
            false,
            true);
        for (int i = 0; i < 3; i++)
        {
            var star = s.stars[i];
            star.gameObject.SetActive(true);
            if (star.transform.parent != s.transform)
                star.transform.SetParent(s.transform, false);
            Rect(star, 520 + i * 48, 257, 40, 36);
            star.sprite = theme.star;
            star.color = Gold;
            star.type = Image.Type.Simple;
            star.preserveAspect = true;
        }
        var labels = new[] { "ĐIỂM", "CHÍNH XÁC", "SAO ĐẠT ĐƯỢC" };
        for (int i = 0; i < 3; i++)
        {
            var card = Panel(
                s.transform,
                "Result stat " + i,
                256 + i * 232,
                312,
                216,
                100,
                i == 0 ? C(255, 248, 222) : i == 1 ? Mint : C(237, 246, 255));
            Edge(card);
            Label(card.transform, "Label", labels[i], 6, 10, 204, 21, 12, Muted, true, true);
            if (i == 0)
            {
                Text(s.texts[1], card.transform, "1780", 4, 35, 208, 48, 32, Ink, true, true);
                visuals.pointsValue = s.texts[1];
            }
            else if (i == 1)
            {
                visuals.accuracyValue = Label(
                    card.transform,
                    "Accuracy value",
                    "100%",
                    4,
                    30,
                    208,
                    42,
                    29,
                    Ink,
                    true,
                    true);
                Text(s.texts[2], card.transform, "10 / 10 đúng", 4, 73, 208, 23, 14, Muted, false, true);
            }
            else
                visuals.starsValue = Label(card.transform, "Stars value", "3/3", 4, 35, 208, 48, 32, Ink, true, true);
        }
        Text(
            s.texts[3],
            s.transform,
            "Kết quả được lưu sau khi hoàn thành.",
            192,
            423,
            800,
            44,
            14,
            Muted,
            false,
            true);
        Button(s.buttons[0], s.transform, "Học bài tiếp theo", 392, 478, 400, 52);
        Button(s.buttons[1], s.transform, "Về lộ trình", 442, 536, 300, 25, false);
    }

    static void Matching(UiScreen s)
    {
        Visuals(s, 978, -5, 64, 64, OwlCompanion.Mood.Question);
    }

    static Sprite Import(string file)
    {
        AssetDatabase.ImportAsset(file);
        var t = (TextureImporter)AssetImporter.GetAtPath(file);
        t.textureType = TextureImporterType.Sprite;
        t.spriteImportMode = SpriteImportMode.Single;
        t.alphaIsTransparency = true;
        t.maxTextureSize = 512;
        t.mipmapEnabled = false;
        t.textureCompression = TextureImporterCompression.Uncompressed;
        t.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Sprite>(file);
    }

    static void Backup(string path)
    {
        var to = Evidence + "backups/" + path.Replace('/', '_');
        if (!File.Exists(to))
            File.Copy(path, to);
    }

    static void Edit(UiScreen template, Action<UiScreen> edit)
    {
        var path = AssetDatabase.GetAssetPath(template);
        Backup(path);
        var root = PrefabUtility.LoadPrefabContents(path);
        try
        {
            edit(root.GetComponent<UiScreen>());
            PrefabUtility.SaveAsPrefabAsset(root, path);
        }
        finally
        {
            PrefabUtility.UnloadPrefabContents(root);
        }
    }

    static void Answer(Button b)
    {
        Rect(b, 0, 0, 582, 72);
        b.image.sprite = rounded;
        b.image.type = Image.Type.Sliced;
        b.image.color = Color.white;
        Edge(b.image);
        var shadow = b.GetComponents<Shadow>().FirstOrDefault(x => !(x is Outline));
        if (!shadow)
            shadow = b.gameObject.AddComponent<Shadow>();
        shadow.effectColor = C(194, 215, 208);
        shadow.effectDistance = new Vector2(0, -4);
        var colors = b.colors;
        colors.normalColor = Color.white;
        colors.highlightedColor = Mint;
        colors.selectedColor = Mint;
        colors.pressedColor = C(194, 228, 214);
        b.colors = colors;
        Text(
            b.GetComponentInChildren<TextMeshProUGUI>(true),
            b.transform,
            "A.  Đáp án",
            22,
            0,
            538,
            72,
            23,
            Ink,
            true,
            true);
    }

    [MenuItem("GameGiaoDuc/UI/Apply Owl Lesson UI")]
    public static void Apply()
    {
        if (EditorApplication.isPlayingOrWillChangePlaymode)
            throw new InvalidOperationException("Stop Play before authoring.");
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.path != "Assets/_Game/Scenes/LearningPath.unity")
            throw new InvalidOperationException("Open LearningPath first.");
        Directory.CreateDirectory(Evidence + "backups");
        if (scene.isDirty)
            EditorSceneManager.SaveScene(scene);
        Backup(scene.path);
        theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>("Assets/_Game/UI/Fonts/StudentWebSans.asset");
        rounded = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentCardRounded.png");
        question = Import("Assets/_Game/UI/OwlQuestion.png");
        encourage = Import("Assets/_Game/UI/OwlEncourage.png");
        happy = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentPathCompanion.png");
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var ui = view.ui;
        Edit(ui.question, Question);
        Edit(ui.trueFalse, Question);
        Edit(ui.feedback, s => Feedback(s, false));
        Edit(ui.matchingFeedback, s => Feedback(s, true));
        Edit(ui.result, Result);
        Edit(ui.matching, Matching);
        var answerPath = AssetDatabase.GetAssetPath(view.answerPrefab);
        Backup(answerPath);
        var answer = PrefabUtility.LoadPrefabContents(answerPath);
        try
        {
            Answer(answer.GetComponent<Button>());
            PrefabUtility.SaveAsPrefabAsset(answer, answerPath);
        }
        finally
        {
            PrefabUtility.UnloadPrefabContents(answer);
        }
        EditorSceneManager.OpenScene(scene.path);
        view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var screens = view.GetComponent<LearningSceneScreens>();
        Question(screens.Get("question", view.ui.question));
        Question(screens.Get("question", view.ui.trueFalse));
        Feedback(screens.Get("feedback", view.ui.feedback), false);
        Feedback(screens.Get("feedback", view.ui.matchingFeedback), true);
        Result(screens.Get("result", view.ui.result));
        Matching(screens.Get("board", view.ui.matching));
        foreach (var binding in screens.bindings)
            binding.instance.gameObject.SetActive(binding.key == "login");
        var shell = view.GetComponentInChildren<UiShell>(true);
        shell.overlay.gameObject.SetActive(false);
        foreach (var c in shell.GetComponentsInChildren<Component>(true))
        {
            if (!c)
                continue;
            EditorUtility.SetDirty(c);
            if (PrefabUtility.IsPartOfPrefabInstance(c))
                PrefabUtility.RecordPrefabInstancePropertyModifications(c);
        }
        EditorSceneManager.MarkSceneDirty(EditorSceneManager.GetActiveScene());
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        AssetDatabase.SaveAssets();
        File.WriteAllText(
            Evidence + "applied.txt",
            "PASS authored owl question/feedback/result screens; runtime verification pending\n"
                + DateTime.UtcNow.ToString("o"));
        Debug.Log("OWL_LESSON_AUTHORED");
    }
}
