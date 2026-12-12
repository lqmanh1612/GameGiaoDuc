using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;

// User-invoked authoring only. Player bindings never run this layout pass.
public static class PlayfulLearningPathAuthoring
{
    public const string Evidence = "production/qa/evidence/playful-learning-path/";
    public const string BuildRoot = "Builds/PlayfulLearningPath20261123/";
    static LearningTheme theme;
    static TMP_FontAsset font;
    static Sprite rounded, owl, check, dashes, locked;
    static readonly Color Teal = C(0, 159, 142),
        Ink = C(29, 55, 66),
        Muted = C(97, 119, 126),
        Mint = C(231, 249, 241),
        Border = C(210, 231, 224),
        Gold = C(249, 190, 41);

    static Color C(byte r, byte g, byte b) => new Color32(r, g, b, 255);

    static void Rect(Component c, float x, float y, float w, float h)
    {
        var r = (RectTransform)c.transform;
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, h);
    }

    static void Stretch(RectTransform r, float x, float y, float w, float bottom)
    {
        r.anchorMin = Vector2.zero;
        r.anchorMax = new Vector2(0, 1);
        r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, -y - bottom);
    }

    static Image Panel(Transform p, string name, float x, float y, float w, float h, Color color, Sprite sprite = null)
    {
        var found = p.Find(name);
        var image = found ? found.GetComponent<Image>() : UiKit.Panel(name, p, x, y, w, h, color, sprite ?? rounded);
        image.gameObject.SetActive(true);
        Rect(image, x, y, w, h);
        image.color = color;
        image.sprite = sprite ?? rounded;
        image.type = sprite ? Image.Type.Simple : Image.Type.Sliced;
        image.raycastTarget = false;
        return image;
    }

    static void Text(
        TextMeshProUGUI t,
        Transform p,
        string text,
        float x,
        float y,
        float w,
        float h,
        int size,
        Color color,
        bool bold = false,
        bool center = false)
    {
        t.transform.SetParent(p, false);
        t.gameObject.SetActive(true);
        Rect(t, x, y, w, h);
        t.text = text;
        t.font = font;
        t.enableAutoSizing = false;
        t.fontSize = size;
        t.fontStyle = bold ? FontStyles.Bold : FontStyles.Normal;
        t.color = color;
        t.characterSpacing = 0;
        t.lineSpacing = 0;
        t.wordSpacing = 0;
        t.alignment = center ? TextAlignmentOptions.Center : TextAlignmentOptions.TopLeft;
        t.textWrappingMode = TextWrappingModes.Normal;
        t.overflowMode = TextOverflowModes.Ellipsis;
        t.raycastTarget = false;
    }

    static TextMeshProUGUI Label(
        Transform p,
        string name,
        string text,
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
            : UiKit.Text(p, text, x, y, w, h, theme, size, color, bold);
        t.name = name;
        Text(t, p, text, x, y, w, h, size, color, bold, center);
        return t;
    }

    static void Edge(Image image, Color color)
    {
        var edge = image.GetComponent<Outline>();
        if (!edge)
            edge = image.gameObject.AddComponent<Outline>();
        edge.effectColor = color;
        edge.effectDistance = new Vector2(1, -1);
    }

    static void Action(
        Button b,
        Transform p,
        string title,
        float x,
        float y,
        float w,
        float h,
        bool primary = false,
        bool active = false,
        bool link = false)
    {
        b.transform.SetParent(p, false);
        b.gameObject.SetActive(true);
        Rect(b, x, y, w, h);
        b.image.sprite = rounded;
        b.image.type = Image.Type.Sliced;
        b.image.color = primary ? Teal : active ? Mint : Color.clear;
        var shadow = b.GetComponents<Shadow>().FirstOrDefault(s => !(s is Outline));
        if (primary)
        {
            if (!shadow)
                shadow = b.gameObject.AddComponent<Shadow>();
            shadow.effectColor = C(0, 111, 101);
            shadow.effectDistance = new Vector2(0, -5);
        }
        else if (shadow)
            UnityEngine.Object.DestroyImmediate(shadow);
        var outline = b.GetComponent<Outline>();
        if (outline)
            UnityEngine.Object.DestroyImmediate(outline);
        Text(
            b.GetComponentInChildren<TextMeshProUGUI>(true),
            b.transform,
            title,
            12,
            0,
            w - 24,
            h,
            primary ? 18 : 16,
            primary ? Color.white : active ? Teal : Ink,
            true,
            true);
        var colors = b.colors;
        colors.normalColor = Color.white;
        colors.highlightedColor = C(230, 255, 247);
        colors.selectedColor = Color.white;
        colors.pressedColor = C(193, 229, 219);
        b.colors = colors;
    }

    static Button NewAction(
        Transform p,
        string name,
        string text,
        float x,
        float y,
        float w,
        float h,
        bool active = false)
    {
        var found = p.Find(name);
        var b = found ? found.GetComponent<Button>() : UiKit.Button(p, text, x, y, w, h, theme, null);
        b.name = name;
        Action(b, p, text, x, y, w, h, false, active);
        return b;
    }

    static void HideChildren(Transform parent)
    {
        foreach (Transform t in parent)
            t.gameObject.SetActive(false);
    }

    static void Path(UiScreen s, RectTransform connector)
    {
        HideChildren(s.transform);
        Stretch((RectTransform)s.transform, 0, 0, 1184, 0);
        var nav = Panel(s.transform, "Learning navigation", 0, 0, 190, 540, Color.white);
        Edge(nav, Border);
        Label(nav.transform, "Section label", "KHÔNG GIAN HỌC TẬP", 16, 24, 160, 42, 11, Muted, true);
        Action(s.buttons[0], nav.transform, "Học tập", 12, 90, 166, 52, false, true);
        Action(s.buttons[1], nav.transform, "Lịch sử", 12, 222, 166, 52);
        Action(s.buttons[2], nav.transform, "Đăng xuất", 12, 468, 166, 42, false, false, true);
        var joyful = s.GetComponent<JoyfulPathScreen>();
        if (!joyful)
            joyful = s.gameObject.AddComponent<JoyfulPathScreen>();
        joyful.classrooms = NewAction(nav.transform, "My classrooms", "Lớp của tôi", 12, 156, 166, 52);
        joyful.settings = NewAction(nav.transform, "My account", "Tài khoản", 12, 288, 166, 52);
        NavigationIcon(s.buttons[0], "Book");
        NavigationIcon(joyful.classrooms, "Class");
        NavigationIcon(s.buttons[1], "History");
        NavigationIcon(joyful.settings, "Account");
        Label(nav.transform, "Encouragement", "Mỗi bài học,\nthêm một điều hay.", 20, 375, 152, 64, 15, Muted);
        Text(s.texts[0], s.transform, "HÀNH TRÌNH HỌC TẬP", 214, 0, 790, 20, 11, Teal, true);
        Text(s.texts[1], s.transform, "Giáo trình của bạn", 214, 27, 800, 50, 28, Ink, true);
        var progressCard = Panel(s.transform, "Progress card", 1030, 90, 150, 188, Color.white);
        Edge(progressCard, Border);
        Label(progressCard.transform, "Title", "Tiến độ", 14, 16, 122, 30, 19, Ink, true);
        Text(s.texts[2], progressCard.transform, "0 / 5 bài đã hoàn thành", 14, 59, 122, 70, 16, Muted);
        Panel(progressCard.transform, "Progress track", 14, 145, 122, 12, Border);
        s.progress.transform.SetParent(progressCard.transform, false);
        s.progress.gameObject.SetActive(true);
        Rect(s.progress, 14, 145, 122, 12);
        s.progress.sprite = rounded;
        s.progress.type = Image.Type.Filled;
        s.progress.fillMethod = Image.FillMethod.Horizontal;
        s.progress.color = Teal;
        var art = Panel(s.transform, "Learning companion", 1020, 310, 164, 160, Color.white, owl);
        art.preserveAspect = true;
        Label(
            s.transform,
            "Companion caption",
            "Từng bước nhỏ,\ntiến bộ mỗi ngày!",
            1024,
            480,
            156,
            58,
            14,
            Teal,
            true,
            true);
        var scroll = s.scrolls[0];
        scroll.gameObject.SetActive(true);
        scroll.transform.SetParent(s.transform, false);
        Stretch((RectTransform)scroll.transform, 214, 90, 800, 4);
        Stretch(scroll.viewport, 0, 0, 800, 0);
        Rect(s.content, 0, 0, 800, 460);
        scroll.scrollSensitivity = 40;
        s.emptyState.transform.SetParent(s.transform, false);
        Rect(s.emptyState.GetComponent<RectTransform>(), 238, 200, 720, 80);
        s.emptyState.SetActive(false);
        joyful.nodeOffsets = new[] {
            new Vector2(0, 0),
            new Vector2(155, 110),
            new Vector2(310, 0),
            new Vector2(465, 110),
            new Vector2(620, 0)
            };
        joyful.connectorPrefab = connector;
        joyful.groupHeight = 330;
        joyful.afterHeader = 22;
    }

    static void Unit(UiScreen s)
    {
        HideChildren(s.transform);
        Rect(s, 0, 0, 790, 100);
        var bg = Panel(s.transform, "Chapter banner", 0, 0, 790, 100, Teal);
        bg.transform.SetAsFirstSibling();
        Text(s.texts[0], s.transform, "CHƯƠNG 1 / Nền tảng Toán học", 24, 19, 680, 64, 23, Color.white, true);
        Panel(s.transform, "Chapter emblem", 726, 25, 42, 42, new Color(1, 1, 1, .2f), theme.star);
    }

    static void Node(UiScreen s)
    {
        // Existing UiScreen references are preserved so external bindings keep working.
        HideChildren(s.transform);
        Rect(s, 0, 0, 160, 188);
        var decoration = s.GetComponent<JoyfulLevelNode>();
        if (!decoration)
            decoration = s.gameObject.AddComponent<JoyfulLevelNode>();
        decoration.pedestal = Panel(s.transform, "Raised base", 34, 20, 92, 92, C(0, 111, 101), theme.circle);
        var button = s.buttons[0];
        button.transform.SetParent(s.transform, false);
        button.gameObject.SetActive(true);
        Rect(button, 34, 12, 92, 92);
        button.transform.SetAsLastSibling();
        button.image.sprite = theme.circle;
        button.image.type = Image.Type.Simple;
        button.image.color = Teal;
        foreach (var effect in button.GetComponents<Shadow>())
            UnityEngine.Object.DestroyImmediate(effect);
        Text(
            button.GetComponentInChildren<TextMeshProUGUI>(true),
            button.transform,
            "1",
            0,
            0,
            92,
            92,
            27,
            Color.white,
            true,
            true);
        s.progress.transform.SetParent(s.transform, false);
        s.progress.gameObject.SetActive(true);
        Rect(s.progress, 26, 4, 108, 108);
        s.progress.sprite = theme.circle;
        s.progress.type = Image.Type.Simple;
        s.progress.color = new Color(0, .64f, .56f, .12f);
        s.progress.transform.SetAsFirstSibling();
        decoration.check = Panel(button.transform, "Completed check", 29, 29, 34, 34, Color.white, check);
        s.emptyState.transform.SetParent(button.transform, false);
        s.emptyState.SetActive(false);
        Rect(s.emptyState.GetComponent<RectTransform>(), 30, 28, 32, 36);
        HideChildren(s.emptyState.transform);
        var lockImage = s.emptyState.GetComponent<Image>();
        if (!lockImage)
            lockImage = s.emptyState.AddComponent<Image>();
        lockImage.sprite = locked;
        lockImage.type = Image.Type.Simple;
        lockImage.color = Color.white;
        lockImage.raycastTarget = false;
        lockImage.preserveAspect = true;
        var hint = Panel(s.transform, "Next lesson hint", 21, -26, 118, 31, Teal);
        Label(hint.transform, "Label", "HỌC TIẾP", 0, 0, 118, 31, 12, Color.white, true, true);
        decoration.readyHint = hint.gameObject;
        Text(s.texts[0], s.transform, "Bài học", 0, 133, 160, 43, 15, Ink, true, true);
        Text(s.texts[1], s.transform, "Sẵn sàng học", 0, 181, 160, 22, 12, Muted, false, true);
        decoration.stars = new Image[3];
        for (int i = 0; i < 3; i++)
            decoration.stars[i] = Panel(
                s.transform,
                "Achievement star " + i,
                44 + i * 25,
                105,
                22,
                22,
                Gold,
                theme.star);
        decoration.check.gameObject.SetActive(false);
        hint.gameObject.SetActive(false);
        foreach (var star in decoration.stars)
            star.gameObject.SetActive(false);
    }

    static void Detail(UiScreen s)
    {
        HideChildren(s.transform);
        Stretch((RectTransform)s.transform, 0, 0, 1280, 0);
        var shade = Panel(s.transform, "Modal shade", 0, 0, 1280, 720, new Color(0, 0, 0, .2f));
        Stretch((RectTransform)shade.transform, 0, 0, 1280, 0);
        shade.raycastTarget = true;
        shade.transform.SetAsFirstSibling();
        var bg = s.GetComponent<Image>();
        if (bg)
        {
            bg.color = new Color(0, 0, 0, .22f);
            bg.raycastTarget = true;
        }
        var card = Panel(s.transform, "Lesson introduction", 340, 100, 600, 510, Color.white);
        Edge(card, Border);
        var icon = Panel(card.transform, "Lesson emblem", 266, 25, 68, 68, Teal, theme.circle);
        Panel(icon.transform, "Star", 18, 18, 32, 32, Color.white, theme.star);
        Text(s.texts[0], card.transform, "Bài học tiếp theo", 28, 112, 544, 72, 29, Ink, true, true);
        Text(s.texts[1], card.transform, "Cùng khám phá bài học mới.", 36, 195, 528, 77, 17, Muted, false, true);
        Panel(card.transform, "Lesson facts", 28, 285, 544, 74, Mint);
        Text(s.texts[2], card.transform, "10 câu · 15 giây/câu\nMục tiêu 60%", 40, 294, 520, 60, 16, Ink, false, true);
        Action(s.buttons[0], card.transform, "Bắt đầu học", 28, 381, 544, 56, true);
        Action(s.buttons[1], card.transform, "Để sau", 190, 452, 220, 40, false, false, true);
    }

    static void Result(UiScreen s)
    {
        HideChildren(s.transform);
        Stretch((RectTransform)s.transform, 0, 0, 1184, 0);
        var card = Panel(s.transform, "Lesson celebration", 260, 0, 664, 554, Color.white);
        Edge(card, Border);
        var art = Panel(card.transform, "Owl celebration", 274, 8, 116, 102, Color.white, owl);
        art.preserveAspect = true;
        Text(s.texts[0], card.transform, "Hoàn thành bài học!", 30, 116, 604, 48, 32, Ink, true, true);
        for (int i = 0; i < 3; i++)
        {
            var star = s.stars[i];
            star.transform.SetParent(card.transform, false);
            star.gameObject.SetActive(true);
            Rect(star, 229 + i * 74, 179, 58, 58);
            star.sprite = theme.star;
            star.type = Image.Type.Simple;
            star.preserveAspect = true;
            star.color = Gold;
        }
        Text(s.texts[1], card.transform, "0 điểm", 30, 253, 604, 48, 31, Ink, true, true);
        Panel(card.transform, "Result facts", 28, 311, 608, 49, Mint);
        Text(s.texts[2], card.transform, "10 / 10 đúng · 100%", 38, 318, 588, 35, 20, Ink, true, true);
        Text(
            s.texts[3],
            card.transform,
            "Kết quả được lưu sau khi hoàn thành.",
            32,
            375,
            600,
            60,
            16,
            Muted,
            false,
            true);
        Action(s.buttons[0], card.transform, "Học bài tiếp theo", 28, 451, 608, 55, true);
        Action(s.buttons[1], card.transform, "Về lộ trình", 180, 515, 304, 32, false, false, true);
    }

    static Sprite Texture(string name, int w, int h, Func<int, int, Color> pixel, bool repeat = false)
    {
        var path = "Assets/_Game/UI/" + name + ".png";
        if (!File.Exists(path))
        {
            var t = new Texture2D(w, h, TextureFormat.RGBA32, false);
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    t.SetPixel(x, y, pixel(x, y));
            t.Apply();
            File.WriteAllBytes(path, t.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(t);
        }
        AssetDatabase.ImportAsset(path);
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.textureType = TextureImporterType.Sprite;
        importer.spriteImportMode = SpriteImportMode.Single;
        importer.textureCompression = TextureImporterCompression.Uncompressed;
        importer.alphaIsTransparency = true;
        importer.wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp;
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Sprite>(path);
    }

    static void NavigationIcon(Button button, string kind)
    {
        Vector2[][] paths;
        if (kind == "Book")
            paths = new[] {
                new[] {
                    new Vector2(8, 12),
                    new Vector2(8, 51),
                    new Vector2(29, 47),
                    new Vector2(32, 44),
                    new Vector2(35, 47),
                    new Vector2(56, 51),
                    new Vector2(56, 12),
                    new Vector2(35, 8),
                    new Vector2(32, 11),
                    new Vector2(29, 8),
                    new Vector2(8, 12)
                    },
                new[] { new Vector2(32, 11), new Vector2(32, 44) }
                };
        else if (kind == "Class")
            paths = new[] {
                new[] {
                    new Vector2(5, 40),
                    new Vector2(32, 55),
                    new Vector2(59, 40),
                    new Vector2(32, 25),
                    new Vector2(5, 40)
                    },
                new[] {
                    new Vector2(15, 33),
                    new Vector2(15, 17),
                    new Vector2(32, 9),
                    new Vector2(49, 17),
                    new Vector2(49, 33)
                    },
                new[] { new Vector2(58, 39), new Vector2(58, 14) }
                };
        else if (kind == "History")
            paths = new[] {
                Enumerable.Range(0, 33)
                    .Select(i => new Vector2(
                        32 + 23 * Mathf.Cos(i * Mathf.PI / 16),
                        32 + 23 * Mathf.Sin(i * Mathf.PI / 16)))
                    .ToArray(),
                new[] { new Vector2(32, 48), new Vector2(32, 32), new Vector2(44, 25) }
                };
        else
            paths = new[] {
                Enumerable.Range(0, 33)
                    .Select(i => new Vector2(
                        32 + 10 * Mathf.Cos(i * Mathf.PI / 16),
                        44 + 10 * Mathf.Sin(i * Mathf.PI / 16)))
                    .ToArray(),
                new[] {
                    new Vector2(10, 9),
                    new Vector2(14, 25),
                    new Vector2(24, 30),
                    new Vector2(40, 30),
                    new Vector2(50, 25),
                    new Vector2(54, 9),
                    new Vector2(10, 9)
                    }
                };
        var sprite = Texture("PathNav" + kind, 64, 64, (x, y) =>
        {
            float distance = 100;
            var p = new Vector2(x, y);
            foreach (var path in paths)
                for (int i = 1; i < path.Length; i++)
                {
                    var a = path[i - 1];
                    var b = path[i];
                    float t = Mathf.Clamp01(Vector2.Dot(p - a, b - a) / (b - a).sqrMagnitude);
                    distance = Mathf.Min(distance, Vector2.Distance(p, a + t * (b - a)));
                }
            return new Color(1, 1, 1, Mathf.Clamp01(2.5f - distance));
        });
        Panel(button.transform, "Navigation icon", 13, 13, 26, 26, Ink, sprite);
        var text = button.GetComponentInChildren<TextMeshProUGUI>(true);
        Rect(text, 49, 0, 112, 52);
        text.fontSize = 15;
        text.alignment = TextAlignmentOptions.MidlineLeft;
    }

    static void Backup(string path)
    {
        var dest = Evidence + "backups/" + path.Replace('/', '_');
        if (!File.Exists(dest))
            File.Copy(path, dest);
    }

    static void Edit(string path, Action<UiScreen> edit)
    {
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

    static void Record(GameObject root)
    {
        foreach (var c in root.GetComponentsInChildren<Component>(true))
            if (c && PrefabUtility.IsPartOfPrefabInstance(c))
                PrefabUtility.RecordPrefabInstancePropertyModifications(c);
    }

    [MenuItem("GameGiaoDuc/UI/Apply Approved Playful Learning Path")]
    public static void Apply()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play before applying authored design.");
        Directory.CreateDirectory(Evidence + "backups");
        var active = EditorSceneManager.GetActiveScene();
        if (active.isDirty)
            EditorSceneManager.SaveScene(active);
        Backup("Assets/_Game/Scenes/LearningPath.unity");
        theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>("Assets/_Game/UI/Fonts/StudentWebSans.asset");
        rounded = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentCardRounded.png");
        const string companionPath = "Assets/_Game/UI/StudentPathCompanion.png";
        if (File.Exists(companionPath))
        {
            AssetDatabase.ImportAsset(companionPath);
            var importer = (TextureImporter)AssetImporter.GetAtPath(companionPath);
            importer.textureType = TextureImporterType.Sprite;
            importer.spriteImportMode = SpriteImportMode.Single;
            importer.alphaIsTransparency = true;
            importer.textureCompression = TextureImporterCompression.Uncompressed;
            importer.SaveAndReimport();
        }
        owl = AssetDatabase.LoadAssetAtPath<Sprite>(
            File.Exists(companionPath) ? companionPath : "Assets/_Game/UI/StudentOwl.png");
        check = Texture("PathCompletedCheck", 64, 64, (x, y) =>
        {
            var p = new Vector2(x, y);
            float Dist(Vector2 a, Vector2 b)
            {
                float t = Mathf.Clamp01(Vector2.Dot(p - a, b - a) / (b - a).sqrMagnitude);
                return Vector2.Distance(p, a + t * (b - a));
            }
            float d = Mathf.Min(
                Dist(new Vector2(10, 31), new Vector2(26, 16)),
                Dist(new Vector2(26, 16), new Vector2(54, 48)));
            return new Color(1, 1, 1, Mathf.Clamp01(5 - d));
        });
        dashes = Texture(
            "PathDashes",
            24,
            12,
            (x, y) => new Color(1, 1, 1, Mathf.Clamp01(4 - Vector2.Distance(new Vector2(x, y), new Vector2(6, 6)))),
            true);
        locked = Texture("PathLocked", 64, 64, (x, y) =>
        {
            bool body = x >= 14 && x <= 50 && y >= 7 && y <= 35;
            float radius = Vector2.Distance(new Vector2(x, y), new Vector2(32, 35));
            bool arch = y >= 35 && radius >= 11 && radius <= 17;
            bool key = Vector2.Distance(new Vector2(x, y), new Vector2(32, 23)) < 4
                || (x >= 30 && x <= 34 && y >= 14 && y <= 23);
            return (body || arch) && !key ? Color.white : Color.clear;
        });
        const string folder = "Assets/_Game/Prefabs/UI/Screens/";
        const string connectorPath = folder + "LearningPathConnector.prefab";
        if (!File.Exists(connectorPath))
        {
            var line = UiKit.Panel("Dotted path connector", null, 0, 0, 120, 12, C(166, 217, 195), dashes);
            line.type = Image.Type.Tiled;
            ((RectTransform)line.transform).pivot = new Vector2(0, .5f);
            line.raycastTarget = false;
            PrefabUtility.SaveAsPrefabAsset(line.gameObject, connectorPath);
            UnityEngine.Object.DestroyImmediate(line.gameObject);
        }
        var connector = AssetDatabase.LoadAssetAtPath<GameObject>(connectorPath).GetComponent<RectTransform>();
        Edit(folder + "LearningPathScreen.prefab", s => Path(s, connector));
        Edit(folder + "UnitHeaderRow.prefab", Unit);
        Edit(folder + "LevelNodeRow.prefab", Node);
        Edit(folder + "LevelDetailPanel.prefab", Detail);
        Edit(folder + "ResultScreen.prefab", Result);
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var screens = view.GetComponent<LearningSceneScreens>();
        Path(screens.Get("path", view.ui.path), connector);
        Detail(screens.Get("modal", view.ui.detail));
        Result(screens.Get("result", view.ui.result));
        foreach (var binding in screens.bindings)
            binding.instance.gameObject.SetActive(binding.key == "login");
        var shell = view.GetComponentInChildren<UiShell>(true);
        shell.overlay.gameObject.SetActive(false);
        Record(shell.gameObject);
        EditorSceneManager.MarkSceneDirty(EditorSceneManager.GetActiveScene());
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        AssetDatabase.SaveAssets();
        File.WriteAllText(
            Evidence + "applied.txt",
            "PASS authored compact path, sidebar, real stars, result and lesson intro\n"
                + DateTime.UtcNow.ToString("o"));
        Debug.Log("PLAYFUL_PATH_AUTHORED");
    }

    public static void BatchApply()
    {
        try
        {
            Apply();
            EditorApplication.Exit(0);
        }
        catch (Exception e)
        {
            Debug.LogException(e);
            EditorApplication.Exit(1);
        }
    }
}
