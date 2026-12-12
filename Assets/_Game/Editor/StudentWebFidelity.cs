using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;

// Explicit authoring migration. Never runs from a player lifecycle callback.
public static class StudentWebFidelity
{
    public const string Evidence = "production/qa/evidence/student-web-fidelity/";
    public const string BuildRoot = "Builds/StudentWebFidelity20261123/";
    static readonly Color Teal = C(8, 125, 122), Ink = C(36, 63, 73), Muted = C(99, 121, 128);
    static LearningTheme theme;
    static TMP_FontAsset webFont;
    static Sprite rounded, owl, spark, dots;

    static Color C(byte r, byte g, byte b) => new Color32(r, g, b, 255);

    static void Rect(Component component, float x, float y, float w, float h)
    {
        var r = (RectTransform)component.transform;
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, h);
    }

    static void StretchY(RectTransform r, float x, float top, float w, float bottom)
    {
        r.anchorMin = Vector2.zero;
        r.anchorMax = new Vector2(0, 1);
        r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -top);
        r.sizeDelta = new Vector2(w, -top - bottom);
    }

    static T Node<T>(Transform parent, string name, Func<T> create) where T : Component
    {
        var child = parent.Find(name);
        var result = child ? child.GetComponent<T>() : create();
        result.name = name;
        result.gameObject.SetActive(true);
        return result;
    }

    static Image Panel(Transform p, string name, float x, float y, float w, float h, Color color)
    {
        var image = Node(p, name, () => UiKit.Panel(name, p, x, y, w, h, color, rounded));
        Rect(image, x, y, w, h);
        image.sprite = rounded;
        image.type = Image.Type.Sliced;
        image.color = color;
        image.raycastTarget = false;
        return image;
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
        bool bold = false)
    {
        var t = Node(p, name, () => UiKit.Text(p, value, x, y, w, h, theme, size, color, bold));
        Rect(t, x, y, w, h);
        t.text = value;
        t.font = webFont;
        t.enableAutoSizing = false;
        t.fontSize = size;
        t.fontStyle = bold ? FontStyles.Bold : FontStyles.Normal;
        t.color = color;
        t.characterSpacing = 0;
        t.wordSpacing = 0;
        t.lineSpacing = size <= 16 ? 40 : size >= 40 ? 6 : 12;
        t.alignment = TextAlignmentOptions.TopLeft;
        t.overflowMode = TextOverflowModes.Ellipsis;
        t.raycastTarget = false;
        return t;
    }

    static void Stroke(Image image, Color color)
    {
        var line = image.GetComponent<Outline>();
        if (!line)
            line = image.gameObject.AddComponent<Outline>();
        line.effectColor = color;
        line.effectDistance = new Vector2(1, -1);
        line.useGraphicAlpha = true;
    }

    static void Action(
        Button button,
        Transform parent,
        string value,
        float x,
        float y,
        float w,
        float h,
        bool primary = false,
        bool link = false)
    {
        if (button.transform.parent != parent)
            button.transform.SetParent(parent, false);
        button.gameObject.SetActive(true);
        Rect(button, x, y, w, h);
        button.image.sprite = theme.rounded;
        button.image.type = Image.Type.Sliced;
        button.image.color = primary ? Teal : link ? Color.clear : Color.white;
        var outline = button.GetComponent<Outline>();
        if (outline)
            UnityEngine.Object.DestroyImmediate(outline);
        var shadow = button.GetComponents<Shadow>().FirstOrDefault(s => !(s is Outline));
        if (link)
        {
            if (shadow)
                UnityEngine.Object.DestroyImmediate(shadow);
        }
        else
        {
            if (!shadow)
                shadow = button.gameObject.AddComponent<Shadow>();
            shadow.effectDistance = new Vector2(0, primary ? -4 : -3);
            shadow.effectColor = primary ? C(6, 98, 95) : C(237, 241, 241);
            if (!primary)
                Stroke(button.image, C(223, 232, 232));
        }
        var t = button.GetComponentInChildren<TextMeshProUGUI>(true);
        Rect(t, link ? 0 : 16, 0, w - (link ? 0 : 32), h);
        t.text = value;
        t.font = webFont;
        t.enableAutoSizing = false;
        t.fontSize = link ? 13 : 15;
        t.textWrappingMode = TextWrappingModes.NoWrap;
        t.overflowMode = TextOverflowModes.Overflow;
        t.fontStyle = FontStyles.Bold;
        t.characterSpacing = 0;
        t.wordSpacing = 0;
        t.lineSpacing = 0;
        t.color = primary ? Color.white : link ? Teal : Ink;
        t.alignment = link ? TextAlignmentOptions.MidlineLeft : TextAlignmentOptions.Center;
    }

    static Button NewAction(
        Transform p,
        string name,
        string text,
        float x,
        float y,
        float w,
        float h,
        bool primary = false,
        bool link = false)
    {
        var b = Node(p, name, () => UiKit.Button(p, text, x, y, w, h, theme, null));
        Action(b, p, text, x, y, w, h, primary, link);
        return b;
    }

    static ScrollRect Page(UiScreen screen, float height)
    {
        var scroll = Node(
            screen.transform,
            "WebPage",
            () => UiKit.Scroll(screen.transform, 0, 0, 1184, 560, height, out _));
        StretchY((RectTransform)screen.transform, 0, 0, 1184, 0);
        StretchY((RectTransform)scroll.transform, 0, 0, 1184, 0);
        StretchY(scroll.viewport, 0, 0, 1184, 0);
        Rect(scroll.content, 0, 0, 1184, height);
        scroll.scrollSensitivity = 42;
        scroll.inertia = true;
        scroll.verticalNormalizedPosition = 1;
        screen.scrolls = new[] { scroll };
        return scroll;
    }

    static void Footer(Transform p, float y, string right)
    {
        Panel(p, "Footer rule", 0, y, 1180, 1, C(228, 238, 238));
        Label(p, "Footer copy", "Tri thức · Mỗi ngày thêm một điều hay.", 0, y + 26, 680, 24, 12, Muted);
        var label = Label(p, "Footer right", right, 890, y + 26, 290, 24, 12, Muted);
        label.alignment = TextAlignmentOptions.TopRight;
    }

    static void Home(UiScreen s)
    {
        foreach (Transform child in s.transform)
            child.gameObject.SetActive(false);
        var page = Page(s, 1120);
        var p = page.content;
        var name = s.texts[0];
        name.transform.SetParent(s.transform, false);
        name.gameObject.SetActive(true);
        Rect(name, 895, -72, 150, 24);
        name.font = webFont;
        name.enableAutoSizing = false;
        name.fontSize = 14;
        name.fontStyle = FontStyles.Bold;
        name.alignment = TextAlignmentOptions.MidlineRight;
        name.color = Ink;
        name.characterSpacing = 0;
        Action(s.buttons[3], s.transform, "Đăng xuất", 1062, -80, 118, 50);
        Label(p, "Eyebrow", "KHÔNG GIAN HỌC TẬP CỦA BẠN", 0, 64, 700, 22, 11, Teal, true).characterSpacing = 1.5f;
        Label(p, "Headline", "Hôm nay, bạn muốn\nkhám phá điều gì?", 0, 102, 720, 126, 50, Ink, true);
        Label(
            p,
            "Introduction",
            "Chọn học theo giáo trình hoặc luyện tập cùng bộ câu hỏi của lớp.",
            0,
            244,
            760,
            32,
            15,
            Muted);
        var art = Panel(p, "Web owl", 895, 52, 285, 250, Color.white);
        art.sprite = owl;
        art.type = Image.Type.Simple;
        art.preserveAspect = true;
        Card(p, "Curriculum card", 0, C(241, 248, 245), C(220, 235, 229), "01", "HỌC THEO LỘ TRÌNH", "Giáo trình",
            "Khám phá các bài học do Admin xuất bản. Hoàn thành từng bài để mở bước tiếp theo trong hành trình.", s.buttons[0], "Vào giáo trình →", 160);
        Card(p, "Classroom card", 602, C(255, 249, 233), C(241, 230, 200), "02", "HỌC CÙNG LỚP CỦA BẠN", "Lớp của tôi",
            "Tham gia bằng mã lớp, chọn bộ câu hỏi giáo viên chia sẻ rồi tự chọn minigame để luyện tập.", s.buttons[1], "Vào lớp của tôi →", 176);
        Label(
            p,
            "Class hint",
            "Mã lớp do giáo viên cung cấp. Bạn chỉ cần tham gia một lần để lớp xuất hiện trong danh sách.",
            0,
            772,
            1180,
            32,
            13,
            Muted);
        Action(s.buttons[4], p, "Cài đặt tài khoản  →", 0, 836, 250, 44, false, true);
        Action(s.buttons[2], p, "Lịch sử học theo giáo trình  →", 0, 912, 320, 44, false, true);
        Panel(p, "Settings rule", 0, 821, 1180, 1, C(228, 238, 238));
        Panel(p, "History rule", 0, 897, 1180, 1, C(228, 238, 238));
        Footer(p, 1038, "Trang chính học sinh");
    }

    static void Card(
        Transform p,
        string name,
        float x,
        Color surface,
        Color border,
        string number,
        string eyebrow,
        string title,
        string description,
        Button button,
        string action,
        int width)
    {
        var card = Panel(p, name, x, 369, 578, 360, surface);
        Stroke(card, border);
        var badge = Panel(card.transform, "Number badge", 32, 32, 48, 48, Color.white);
        badge.sprite = theme.rounded;
        var n = Label(badge.transform, "Number", number, 0, 0, 48, 48, 16, Teal, true);
        n.alignment = TextAlignmentOptions.Center;
        Label(card.transform, "Eyebrow", eyebrow, 32, 106, 514, 22, 11, Teal, true).characterSpacing = 1.2f;
        Label(card.transform, "Title", title, 32, 144, 514, 42, 28, Ink, true);
        Label(card.transform, "Description", description, 32, 204, 514, 68, 15, Muted);
        Action(button, card.transform, action, 32, 278, width, 50, true);
    }

    static void Input(TMP_InputField input, Transform p, float y)
    {
        if (input.transform.parent != p)
            input.transform.SetParent(p, false);
        input.gameObject.SetActive(true);
        Rect(input, 0, y, 470, 50);
        Stroke(input.GetComponent<Image>(), C(217, 227, 227));
        Rect(input.textViewport, 14, 0, 442, 50);
        Rect(input.textComponent, 0, 0, 442, 50);
        foreach (var t in input.GetComponentsInChildren<TextMeshProUGUI>(true))
        {
            Rect(t, 0, 0, 442, 50);
            t.font = webFont;
            t.enableAutoSizing = false;
            t.fontSize = 15;
            t.fontStyle = FontStyles.Normal;
            t.characterSpacing = 0;
            t.lineSpacing = 0;
            t.alignment = TextAlignmentOptions.MidlineLeft;
        }
    }

    static void Login(UiScreen s)
    {
        foreach (Transform child in s.transform)
            child.gameObject.SetActive(false);
        var page = Page(s, 890);
        var p = page.content;
        var links = s.GetComponent<LoginPortalLinks>();
        var form = Panel(p, "Web form", 72, 36, 470, 760, Color.white);
        var extras = s.GetComponent<StudentLoginExtras>();
        if (!extras)
            extras = s.gameObject.AddComponent<StudentLoginExtras>();
        extras.portals = links;
        extras.password = s.inputs[1];
        extras.back = NewAction(form.transform, "Back", "← Về trang đầu", 0, 0, 200, 28, false, true);
        var tabs = Panel(form.transform, "Role tabs", 0, 52, 470, 50, C(240, 245, 244));
        tabs.sprite = theme.rounded;
        Panel(tabs.transform, "Selected student", 5, 5, 225, 40, Color.white).sprite = theme.rounded;
        var student = Label(tabs.transform, "Student label", "Học sinh", 5, 5, 225, 40, 14, Teal, true);
        student.alignment = TextAlignmentOptions.Center;
        extras.teacherTab = NewAction(tabs.transform, "Teacher tab", "Giáo viên", 240, 5, 225, 40, false, true);
        extras.teacherTab.GetComponentInChildren<TextMeshProUGUI>().alignment = TextAlignmentOptions.Center;
        Label(form.transform, "Eyebrow", "ĐĂNG NHẬP HỌC SINH", 0, 134, 470, 22, 11, Teal, true).characterSpacing = 1.5f;
        Label(form.transform, "Headline", "Chào bạn, nhà khám\nphá!", 0, 174, 470, 122, 50, Ink, true);
        Label(
            form.transform,
            "Introduction",
            "Chọn bộ câu hỏi của lớp và chơi minigame bạn yêu thích.",
            0,
            314,
            470,
            42,
            15,
            Muted);
        Label(form.transform, "Username label", "Tên đăng nhập", 0, 365, 470, 24, 13, Ink, true);
        Input(s.inputs[0], form.transform, 392);
        Label(form.transform, "Password label", "Mật khẩu", 0, 462, 470, 24, 13, Ink, true);
        Input(s.inputs[1], form.transform, 488);
        Rect(s.inputs[1].textViewport, 14, 0, 380, 50);
        s.inputs[1].textComponent.rectTransform.sizeDelta = new Vector2(380, 50);
        extras.passwordToggle = NewAction(form.transform, "Password visibility", "Hiện", 414, 493, 50, 40, false, true);
        Action(s.buttons[0], form.transform, "Vào học thôi!", 0, 564, 470, 50, true);
        s.buttons[0].GetComponentInChildren<TextMeshProUGUI>().alignment = TextAlignmentOptions.MidlineLeft;
        Label(
            s.buttons[0].transform,
            "Arrow",
            "→",
            430,
            0,
            20,
            50,
            18,
            Color.white).alignment = TextAlignmentOptions.Center;
        extras.recovery = NewAction(form.transform, "Forgot password", "Quên mật khẩu?", 0, 636, 210, 36, false, true);
        links.accountHelp.transform.SetParent(form.transform, false);
        links.accountHelp.gameObject.SetActive(true);
        Rect(links.accountHelp, 0, 686, 150, 30);
        links.accountHelp.enableAutoSizing = false;
        links.accountHelp.fontSize = 13;
        links.accountHelp.font = webFont;
        links.accountHelp.fontStyle = FontStyles.Normal;
        links.accountHelp.color = Muted;
        var controls = s.GetComponent<LearningSceneControls>();
        if (controls && controls.register)
            Action(controls.register, form.transform, "Tạo tài khoản", 126, 680, 170, 40, false, true);
        Input(s.inputs[2], form.transform, 730);
        s.inputs[2].gameObject.SetActive(false);
        Action(links.settings, p, "Cấu hình kết nối", 642, 650, 220, 40, false, true);
        Action(links.teacher, s.transform, "Dành cho giáo viên", 900, -80, 185, 50, false, true);
        Action(links.admin, p, "Dành cho Admin →", 982, 849, 198, 40, false, true);
        var art = Panel(p, "Web illustration", 642, 36, 470, 570, C(234, 246, 240));
        var pattern = Panel(art.transform, "Dot pattern", 12, 12, 446, 546, Color.white);
        pattern.sprite = dots;
        pattern.type = Image.Type.Tiled;
        Label(
            art.transform,
            "Eyebrow",
            "BƯỚC NHỎ HÔM NAY",
            40,
            42,
            390,
            30,
            11,
            Teal,
            true).alignment = TextAlignmentOptions.Center;
        var image = Panel(art.transform, "Owl", 70, 101, 330, 245, Color.white);
        image.sprite = owl;
        image.type = Image.Type.Simple;
        image.preserveAspect = true;
        var title = Label(
            art.transform,
            "Title",
            "Tò mò một chút. Biết\nthêm thật nhiều.",
            40,
            370,
            390,
            78,
            28,
            Ink,
            true);
        title.alignment = TextAlignmentOptions.Center;
        var copy = Label(
            art.transform,
            "Body",
            "Mỗi bài học là một cơ hội để thử sức\nvà khám phá điều mới.",
            40,
            456,
            390,
            55,
            14,
            Muted);
        copy.alignment = TextAlignmentOptions.Center;
        Label(
            art.transform,
            "Dots",
            "•  •  •",
            180,
            520,
            110,
            24,
            16,
            C(116, 184, 171)).alignment = TextAlignmentOptions.Center;
        Footer(p, 823, "");
    }

    static void Header(UiShell shell)
    {
        var scaler = shell.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ConstantPixelSize;
        scaler.scaleFactor = 1;
        var density = shell.GetComponent<StudentViewportScale>();
        if (!density)
            density = shell.gameObject.AddComponent<StudentViewportScale>();
        density.designWidth = 1280;
        density.maximumScale = 1;
        var safe = (RectTransform)shell.motion.transform.parent;
        safe.anchorMin = new Vector2(.5f, 0);
        safe.anchorMax = new Vector2(.5f, 1);
        safe.pivot = new Vector2(.5f, .5f);
        safe.anchoredPosition = Vector2.zero;
        safe.sizeDelta = new Vector2(1280, 0);
        StretchY(shell.body, 48, 112, 1184, 24);
        StretchY(shell.overlay, 0, 0, 1280, 0);
        foreach (var t in safe.GetComponentsInChildren<TextMeshProUGUI>(true))
        {
            if (t.transform.parent == safe && t.text == "tri thức.")
            {
                Rect(t, 100, 28, 260, 48);
                t.font = webFont;
                t.enableAutoSizing = false;
                t.fontSize = 31;
                t.fontStyle = FontStyles.Bold;
                t.characterSpacing = -1;
                t.alignment = TextAlignmentOptions.MidlineLeft;
            }
            if (t.transform.parent == safe && t.text.StartsWith("Mỗi bài học"))
                t.gameObject.SetActive(false);
        }
        var mark = safe.Find("StudentBrandMark");
        if (mark)
        {
            Rect(mark, 48, 34, 43, 43);
            var star = mark.Find("Star").GetComponent<Image>();
            Rect(star, 7, 7, 29, 29);
            star.sprite = spark;
            star.type = Image.Type.Simple;
        }
        foreach (Transform child in safe)
            if (child.GetComponent<Image>()
                && child != shell.overlay
                && ((RectTransform)child).sizeDelta == new Vector2(1280, 720))
                StretchY((RectTransform)child, 0, 0, 1280, 0);
        Action(shell.motion, safe, "Hiệu ứng: bật", 740, 34, 140, 44, false, true);
        if (shell.home)
            Action(shell.home, safe, "Trang chính", 590, 34, 136, 44, false, true);
        Rect(shell.status, 48, 86, 800, 20);
        shell.status.fontSize = 13;
    }

    static Sprite Texture(string name, int size, Func<int, int, Color> pixel, int border = 0, bool repeat = false)
    {
        string path = "Assets/_Game/UI/" + name + ".png";
        if (!File.Exists(path))
        {
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false);
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                    tex.SetPixel(x, y, pixel(x, y));
            tex.Apply();
            File.WriteAllBytes(path, tex.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(tex);
        }
        AssetDatabase.ImportAsset(path);
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.textureType = TextureImporterType.Sprite;
        importer.spriteImportMode = SpriteImportMode.Single;
        importer.textureCompression = TextureImporterCompression.Uncompressed;
        importer.alphaIsTransparency = true;
        importer.spriteBorder = new Vector4(border, border, border, border);
        importer.wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp;
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Sprite>(path);
    }

    static void Record(GameObject root)
    {
        foreach (var c in root.GetComponentsInChildren<Component>(true))
            if (c && PrefabUtility.IsPartOfPrefabInstance(c))
                PrefabUtility.RecordPrefabInstancePropertyModifications(c);
    }

    static void Edit(string path, Action<GameObject> change)
    {
        var root = PrefabUtility.LoadPrefabContents(path);
        try
        {
            change(root);
            PrefabUtility.SaveAsPrefabAsset(root, path);
        }
        finally
        {
            PrefabUtility.UnloadPrefabContents(root);
        }
    }

    [MenuItem("GameGiaoDuc/UI/Match Original Student Web Layout")]
    public static void Apply()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play before authoring.");
        Directory.CreateDirectory(Evidence);
        var active = EditorSceneManager.GetActiveScene();
        if (active.isDirty)
            EditorSceneManager.SaveScene(active);
        Directory.CreateDirectory(Evidence + "backups");
        if (active.path == "Assets/_Game/Scenes/LearningPath.unity"
            && !File.Exists(Evidence + "backups/LearningPath-editor-before.unity"))
            File.Copy(active.path, Evidence + "backups/LearningPath-editor-before.unity");
        theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        const string fontPath = "Assets/_Game/UI/Fonts/StudentWebSans.asset";
        if (!File.Exists(fontPath) && !AssetDatabase.CopyAsset(AssetDatabase.GetAssetPath(theme.font), fontPath))
            throw new Exception("Cannot copy bundled font for web typography.");
        webFont = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>(fontPath);
        var fontSettings = new SerializedObject(webFont);
        fontSettings.FindProperty("boldSpacing").floatValue = 0;
        fontSettings.ApplyModifiedPropertiesWithoutUndo();
        EditorUtility.SetDirty(webFont);
        owl = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentOwl.png");
        rounded = Texture("StudentCardRounded", 128, (x, y) =>
        {
            float dx = Mathf.Max(Mathf.Abs(x - 63.5f) - 39.5f, 0), dy = Mathf.Max(Mathf.Abs(y - 63.5f) - 39.5f, 0);
            float distance = Mathf.Sqrt(dx * dx + dy * dy);
            return new Color(1, 1, 1, Mathf.Clamp01(24.5f - distance));
        }, 24);
        spark = Texture(
            "StudentSpark",
            64,
            (
                x,
                y) => Mathf.Pow(Mathf.Abs(x - 31.5f) / 31.5f, .6f) + Mathf.Pow(Mathf.Abs(y - 31.5f) / 31.5f, .6f) < 1
                    ? Color.white
                    : Color.clear);
        dots = Texture(
            "StudentDots",
            24,
            (x, y) => x == 12 && y == 12 ? new Color(.51f, .74f, .68f, .5f) : Color.clear,
            0,
            true);
        Edit("Assets/_Game/Prefabs/UI/Screens/StudentHomeScreen.prefab", root => Home(root.GetComponent<UiScreen>()));
        Edit("Assets/_Game/Prefabs/UI/Screens/AuthScreen.prefab", root => Login(root.GetComponent<UiScreen>()));
        Edit("Assets/_Game/Prefabs/UI/Screens/LearningCanvas.prefab", root => Header(root.GetComponent<UiShell>()));
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        var camera = Camera.main;
        if (camera)
        {
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = Color.white;
            EditorUtility.SetDirty(camera);
        }
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var shell = view.GetComponentInChildren<UiShell>(true);
        Header(shell);
        var screens = view.GetComponent<LearningSceneScreens>();
        Home(screens.Get("home", view.ui.home));
        Login(screens.Get("login", view.ui.login));
        foreach (var b in screens.bindings)
            b.instance.gameObject.SetActive(b.key == "login");
        Record(shell.gameObject);
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        AssetDatabase.SaveAssets();
        File.WriteAllText(
            Evidence + "applied.txt",
            "Original web typography/spacing/cards/login authored\n" + DateTime.UtcNow.ToString("o"));
    }
}
