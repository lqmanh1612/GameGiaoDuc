using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using GameGiaoDuc.Learning;

public static class StudentWebStyle
{
    public const string Evidence = "production/qa/evidence/student-web-unity/";
    static readonly Color Teal = new Color32(8, 125, 122, 255),
        Ink = new Color32(36, 63, 73, 255),
        Muted = new Color32(99, 121, 128, 255),
        Surface = new Color32(241, 248, 245, 255),
        Warm = new Color32(255, 249, 233, 255);
    static LearningTheme theme;

    static void Rect(Component c, float x, float y, float w, float h)
    {
        var r = (RectTransform)c.transform;
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, h);
    }

    static void Backup(string path)
    {
        string dest = Evidence + "backups/" + path.Replace('/', '_');
        if (!File.Exists(dest))
            File.Copy(path, dest);
    }

    static void Style(GameObject root)
    {
        foreach (var text in root.GetComponentsInChildren<TextMeshProUGUI>(true))
        {
            text.characterSpacing = 0;
            text.wordSpacing = 0;
            text.lineSpacing = 3;
            if (text.color.g > .4f && text.color.r < .3f && text.color.b < .55f)
                text.color = Teal;
            else if (text.color.g < .65f && text.color.r < .65f)
                text.color = text.color.r > .3f ? Muted : Ink;
            if (text.fontSize > 22 && text.fontSize < 28)
                text.fontSize = 22;
        }
        foreach (var image in root.GetComponentsInChildren<Image>(true))
        {
            var c = image.color;
            if (c.a < .9f)
                continue;
            if (c.g > .5f && c.r < .3f && c.b < .55f)
                image.color = Teal;
            if (c.r > .9f && c.r < .97f && c.g > .94f && c.b > .97f)
                image.color = Color.white;
            if (image.sprite
                && image.type == Image.Type.Sliced
                && (image.sprite.name == "Rounded" || image.sprite.name == "StudentRounded"))
                image.sprite = theme.rounded;
            if (image.name.StartsWith("Owl"))
            {
                image.sprite = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentOwl.png");
                image.type = Image.Type.Simple;
                image.preserveAspect = true;
            }
            if (c == Color.white
                && (image.name.Contains("Card") || image.GetComponent<Button>() || image.GetComponent<TMP_InputField>())
                && !image.GetComponent<Outline>())
            {
                var outline = image.gameObject.AddComponent<Outline>();
                outline.effectColor = new Color32(220, 235, 229, 255);
                outline.effectDistance = new Vector2(1, -1);
            }
        }
        foreach (var button in root.GetComponentsInChildren<Button>(true))
        {
            var label = button.GetComponentInChildren<TextMeshProUGUI>(true);
            if (label)
            {
                label.fontStyle = FontStyles.Bold;
                label.characterSpacing = 0;
                label.fontSizeMin = 14;
                label.fontSizeMax = Mathf.Min(22, label.fontSizeMax);
            }
            var colors = button.colors;
            colors.highlightedColor = new Color(.88f, 1, 1);
            colors.disabledColor = new Color(.7f, .78f, .78f);
            button.colors = colors;
        }
        Record(root);
    }

    static void Record(GameObject root)
    {
        foreach (var component in root.GetComponentsInChildren<Component>(true))
            if (component && PrefabUtility.IsPartOfPrefabInstance(component))
                PrefabUtility.RecordPrefabInstancePropertyModifications(component);
    }

    static void Edit(string path, Action<GameObject> change)
    {
        Backup(path);
        var root = PrefabUtility.LoadPrefabContents(path);
        try
        {
            Style(root);
            ArcadeHeader(root);
            change(root);
            PrefabUtility.SaveAsPrefabAsset(root, path);
        }
        finally
        {
            PrefabUtility.UnloadPrefabContents(root);
        }
    }

    static void ArcadeHeader(GameObject root)
    {
        foreach (var layout in root.GetComponentsInChildren<AuthoredUiLayout>(true))
            foreach (var slot in layout.slots.Where(s => s.parent == layout.root))
            {
                var image = slot.target.GetComponent<Image>();
                if (image && (slot.target.sizeDelta.y == 111 || slot.target.sizeDelta.y == 112))
                    image.color = Color.white;
                var text = slot.target.GetComponent<TextMeshProUGUI>();
                if (text && slot.target.anchoredPosition.y > -112)
                {
                    text.color = Ink;
                    if (text.text.Contains("KNOWLEDGE") || text.text.Contains("MONSTER"))
                        text.fontSize = 30;
                }
            }
    }

    static Sprite Sprite(string path, bool rounded = false)
    {
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.textureType = TextureImporterType.Sprite;
        importer.spriteImportMode = SpriteImportMode.Single;
        importer.alphaIsTransparency = true;
        importer.textureCompression = TextureImporterCompression.Uncompressed;
        if (rounded)
            importer.spriteBorder = new Vector4(12, 12, 12, 12);
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Sprite>(path);
    }

    [MenuItem("GameGiaoDuc/UI/Apply Student Web Design")]
    public static void Apply()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play first.");
        Directory.CreateDirectory(Evidence + "backups");
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.isDirty)
            EditorSceneManager.SaveScene(scene);
        Backup("Assets/_Game/Scenes/LearningPath.unity");
        Backup("Assets/_Game/UI/LearningTheme.asset");
        theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        string roundedPath = "Assets/_Game/UI/StudentRounded.png";
        if (!File.Exists(roundedPath))
        {
            var tex = new Texture2D(64, 64, TextureFormat.RGBA32, false);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    float dx = Mathf.Max(Mathf.Abs(x - 31.5f) - 19.5f, 0),
                        dy = Mathf.Max(Mathf.Abs(y - 31.5f) - 19.5f, 0);
                    tex.SetPixel(x, y, dx * dx + dy * dy <= 144 ? Color.white : Color.clear);
                }
            tex.Apply();
            File.WriteAllBytes(roundedPath, tex.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(tex);
        }
        AssetDatabase.ImportAsset(roundedPath);
        AssetDatabase.ImportAsset("Assets/_Game/UI/StudentOwl.png");
        theme.rounded = Sprite(roundedPath, true);
        var owl = Sprite("Assets/_Game/UI/StudentOwl.png");
        theme.background = Color.white;
        theme.primary = Teal;
        theme.ink = Ink;
        theme.muted = Muted;
        theme.disabled = new Color32(173, 190, 190, 255);
        theme.error = new Color32(150, 46, 56, 255);
        EditorUtility.SetDirty(theme);
        AssetDatabase.SaveAssets();
        foreach (string guid in AssetDatabase.FindAssets("t:Prefab", new[] { "Assets/_Game/Prefabs/UI" }))
            Edit(AssetDatabase.GUIDToAssetPath(guid), _ => { });
        var ui = AssetDatabase.LoadAssetAtPath<LearningUiCatalog>(
            "Assets/_Game/Prefabs/UI/Screens/LearningUiCatalog.asset");
        Edit("Assets/_Game/Prefabs/UI/Screens/AuthScreen.prefab", root => Login(root, owl));
        string homePath = "Assets/_Game/Prefabs/UI/Screens/StudentHomeScreen.prefab";
        if (!File.Exists(homePath))
        {
            var root = UiKit.Rect("StudentHomeScreen", null, 0, 0, 1184, 560).gameObject;
            var s = root.AddComponent<UiScreen>();
            var greeting = UiKit.Text(root.transform, "Xin chào, bạn", 0, 0, 700, 28, theme, 16, Muted);
            UiKit.Text(root.transform, "KHÔNG GIAN HỌC TẬP CỦA BẠN", 0, 38, 750, 26, theme, 13, Teal, true);
            UiKit.Text(root.transform, "Hôm nay, bạn muốn\nkhám phá điều gì?", 0, 76, 770, 115, theme, 42, Ink, true);
            var art = UiKit.Panel("Owl from web", root.transform, 850, 0, 290, 210, Color.white, owl);
            art.preserveAspect = true;
            var a = Card(
                root.transform,
                0,
                230,
                Surface,
                "01",
                "Giáo trình",
                "Khám phá bài học và hoàn thành từng bước trong hành trình.",
                "Vào giáo trình →");
            var b = Card(
                root.transform,
                592,
                230,
                Warm,
                "02",
                "Lớp của tôi",
                "Tham gia bằng mã lớp, chọn bộ câu hỏi rồi tự chọn minigame.",
                "Vào lớp của tôi →");
            var history = UiKit.Button(root.transform, "Lịch sử học tập", 0, 508, 230, 44, theme, null);
            var settings = UiKit.Button(root.transform, "Cài đặt tài khoản", 246, 508, 250, 44, theme, null);
            var logout = UiKit.Button(root.transform, "Đăng xuất", 1000, 508, 160, 44, theme, null);
            s.texts = new[] { greeting };
            s.buttons = new[] { a, b, history, logout, settings };
            s.inputs = new TMP_InputField[0];
            s.scrolls = new ScrollRect[0];
            PrefabUtility.SaveAsPrefabAsset(root, homePath);
            UnityEngine.Object.DestroyImmediate(root);
        }
        ui.home = AssetDatabase.LoadAssetAtPath<GameObject>(homePath).GetComponent<UiScreen>();
        EditorUtility.SetDirty(ui);
        AssetDatabase.SaveAssets();
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var shell = view.GetComponentInChildren<UiShell>(true);
        var screens = view.GetComponent<LearningSceneScreens>();
        if (!screens.bindings.Any(b => b.key == "home"))
            screens.bindings.Add(new LearningSceneScreens.Binding
            {
                key = "home",
                template = ui.home,
                instance = ((GameObject)PrefabUtility.InstantiatePrefab(
                    ui.home.gameObject,
                    shell.body)).GetComponent<UiScreen>()
            });
        if (!shell.home)
            shell.home = UiKit.Button(shell.transform, "Trang chính", 690, 28, 230, 44, theme, null);
        foreach (var text in shell.GetComponentsInChildren<TextMeshProUGUI>(true))
            if (text.text == "QUIZ / HÀNH TRÌNH TRI THỨC" || text.text.Contains("tri thức."))
            {
                text.text = "tri thức.";
                text.fontSize = 30;
                text.color = Ink;
                Rect(text, 100, 26, 400, 42);
                if (!text.transform.parent.Find("StudentBrandMark"))
                {
                    var mark = UiKit.Panel(
                        "StudentBrandMark",
                        text.transform.parent,
                        48,
                        28,
                        38,
                        38,
                        Teal,
                        theme.rounded);
                    var star = UiKit.Panel("Star", mark.transform, 7, 7, 24, 24, Color.white, theme.star);
                    star.type = Image.Type.Simple;
                }
            }
        foreach (var binding in screens.bindings)
        {
            Style(binding.instance.gameObject);
            binding.instance.gameObject.SetActive(binding.key == "login");
        }
        var login = screens.Get("login", ui.login);
        Login(login.gameObject, owl);
        var register = login.GetComponent<LearningSceneControls>().register;
        Rect(register, 620, 380, 500, 50);
        register.image.color = Teal;
        register.gameObject.SetActive(true);
        shell.home.gameObject.SetActive(false);
        shell.overlay.gameObject.SetActive(false);
        shell.status.color = Muted;
        Style(shell.gameObject);
        shell.motion.image.color = Surface;
        shell.motion.GetComponentInChildren<TextMeshProUGUI>().color = Ink;
        Record(shell.gameObject);
        EditorUtility.SetDirty(screens);
        EditorUtility.SetDirty(shell);
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        foreach (string name in new[] { "KnowledgeDefensePrototype", "MonsterBrawlPrototype" })
        {
            string path = "Assets/_Game/Scenes/" + name + ".unity";
            Backup(path);
            EditorSceneManager.OpenScene(path);
            foreach (var layout in UnityEngine.Object.FindObjectsByType<AuthoredUiLayout>(
                FindObjectsInactive.Include,
                FindObjectsSortMode.None))
            {
                Style(layout.gameObject);
                foreach (var slot in layout.slots.Where(s => s.parent == layout.root))
                {
                    if (slot.target.GetComponent<Image>() && slot.target.sizeDelta.y == 112
                        || slot.target.GetComponent<Image>() && slot.target.sizeDelta.y == 111)
                        slot.target.GetComponent<Image>().color = Color.white;
                    var text = slot.target.GetComponent<TextMeshProUGUI>();
                    if (text && slot.target.anchoredPosition.y > -112)
                    {
                        text.color = Ink;
                        if (text.text.Contains("KNOWLEDGE") || text.text.Contains("MONSTER"))
                            text.fontSize = 30;
                    }
                }
            }
            foreach (var root in EditorSceneManager.GetActiveScene().GetRootGameObjects())
                Record(root);
            EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        }
        AssetDatabase.SaveAssets();
        StudentWebFidelity.Apply();
        File.WriteAllText(
            Evidence + "applied.txt",
            "PASS Student web design applied; original web layout revision follows\n" + DateTime.UtcNow.ToString("o"));
    }

    static Button Card(
        Transform parent,
        float x,
        float y,
        Color color,
        string number,
        string title,
        string body,
        string action)
    {
        var card = UiKit.Panel(title, parent, x, y, 568, 250, color, theme.rounded);
        UiKit.Text(card.transform, number, 24, 20, 50, 30, theme, 18, Teal, true);
        UiKit.Text(card.transform, title, 24, 60, 510, 42, theme, 30, Ink, true);
        UiKit.Text(card.transform, body, 24, 112, 510, 60, theme, 21, Muted);
        return UiKit.Button(card.transform, action, 24, 184, 510, 46, theme, null);
    }

    static void Login(GameObject root, Sprite owl)
    {
        var s = root.GetComponent<UiScreen>();
        var links = root.GetComponent<LoginPortalLinks>();
        var card = root.transform.Find("LoginCard");
        foreach (Transform child in root.transform)
            if (child != card
                && child != links.teacher.transform
                && child != links.admin.transform
                && child != links.settings.transform
                && child.GetComponent<LearningSceneControls>() == null)
                child.gameObject.SetActive(false);
        Rect(card, 0, 0, 540, 490);
        foreach (var image in card.GetComponents<Image>())
            image.color = Color.white;
        foreach (var text in card.GetComponentsInChildren<TextMeshProUGUI>(true))
        {
            if (text.text.Contains("Đăng nhập học sinh") || text.text == "Chào mừng bạn trở lại")
            {
                text.text = "Đăng nhập học sinh";
                Rect(text, 28, 22, 484, 46);
                text.fontSize = 30;
                text.fontSizeMax = 30;
            }
            if (text.text.StartsWith("Đăng nhập để") || text.text.StartsWith("Dùng tài khoản"))
            {
                text.text = "Tiếp tục hành trình học tập của bạn.";
                Rect(text, 28, 74, 484, 28);
                text.fontSize = 17;
            }
            if (text.text == "Tên đăng nhập")
            {
                Rect(text, 28, 108, 484, 24);
                text.fontSize = 16;
            }
            if (text.text == "Mật khẩu")
            {
                Rect(text, 28, 212, 484, 24);
                text.fontSize = 16;
            }
            if (text.text.StartsWith("Giáo viên và Admin chọn"))
                text.gameObject.SetActive(false);
        }
        Rect(s.inputs[0], 28, 140, 484, 52);
        Rect(s.inputs[1], 28, 244, 484, 52);
        Rect(s.inputs[2], 28, 390, 484, 52);
        Rect(s.buttons[0], 28, 324, 484, 50);
        Rect(links.accountHelp, 28, 390, 484, 50);
        links.accountHelp.fontSize = 16;
        Rect(links.teacher, 620, 462, 240, 42);
        Rect(links.admin, 880, 462, 240, 42);
        Rect(links.settings, 28, 505, 230, 38);
        links.teacher.gameObject.SetActive(true);
        links.admin.gameObject.SetActive(true);
        links.settings.gameObject.SetActive(true);
        foreach (var secondary in new[] { links.teacher, links.admin, links.settings })
        {
            secondary.image.color = Surface;
            secondary.GetComponentInChildren<TextMeshProUGUI>(true).color = Teal;
        }
        foreach (var hint in links.settings.GetComponentsInChildren<TextMeshProUGUI>(true))
            if (hint.text.StartsWith("Tùy chọn cho bản"))
                hint.gameObject.SetActive(false);
        if (!root.transform.Find("WebStudentArt"))
        {
            var art = UiKit.Panel("WebStudentArt", root.transform, 620, 0, 500, 350, Surface, theme.rounded);
            var image = UiKit.Panel("Owl", art.transform, 120, 8, 260, 228, Color.white, owl);
            image.preserveAspect = true;
            UiKit.Text(
                art.transform,
                "Mỗi ngày thêm một điều hay.",
                30,
                244,
                440,
                40,
                theme,
                25,
                Ink,
                true).alignment = TextAlignmentOptions.Center;
            UiKit.Text(
                art.transform,
                "Học theo giáo trình. Luyện tập cùng lớp.",
                30,
                292,
                440,
                36,
                theme,
                17,
                Muted).alignment = TextAlignmentOptions.Center;
        }
        var existingArt = root.transform.Find("WebStudentArt");
        if (existingArt)
            existingArt.gameObject.SetActive(true);
    }
}
