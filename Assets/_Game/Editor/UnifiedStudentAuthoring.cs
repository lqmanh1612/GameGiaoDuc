using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Practice;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

// Explicit, additive authoring. Existing latest official/arcade layouts are reused.
public static class UnifiedStudentAuthoring
{
    const string Folder = "Assets/_Game/Prefabs/UI/Student", Evidence = "production/qa/evidence/unified-student-unity/";
    static LearningTheme theme;
    static TMP_FontAsset font;
    static Sprite rounded, owl;
    static readonly Color Ink = new Color32(35, 63, 73, 255),
        Teal = new Color32(8, 125, 122, 255),
        Muted = new Color32(99, 121, 128, 255),
        Border = new Color32(220, 235, 229, 255);

    static void Need(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }

    static void Rect(Component c, float x, float y, float w, float h)
    {
        var r = (RectTransform)c.transform;
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, h);
    }

    static void Stretch(RectTransform r)
    {
        r.anchorMin = Vector2.zero;
        r.anchorMax = Vector2.one;
        r.pivot = new Vector2(0, 1);
        r.offsetMin = r.offsetMax = Vector2.zero;
    }

    static Image Panel(Transform p, string name, float x, float y, float w, float h, Color color)
    {
        var i = UiKit.Panel(name, p, x, y, w, h, color, rounded);
        i.raycastTarget = false;
        return i;
    }

    static void Edge(Image image)
    {
        var edge = image.gameObject.AddComponent<Outline>();
        edge.effectColor = Border;
        edge.effectDistance = new Vector2(1, -1);
    }

    static TextMeshProUGUI Text(
        Transform p,
        string name,
        string value,
        float x,
        float y,
        float w,
        float h,
        int size = 18,
        bool bold = false,
        Color? color = null)
    {
        var t = UiKit.Text(p, value, x, y, w, h, theme, size, color ?? Ink, bold);
        t.name = name;
        t.font = font;
        t.enableAutoSizing = false;
        t.fontSize = size;
        t.textWrappingMode = TextWrappingModes.Normal;
        t.overflowMode = TextOverflowModes.Ellipsis;
        t.alignment = TextAlignmentOptions.TopLeft;
        return t;
    }

    static Button Button(
        Transform p,
        string name,
        string label,
        float x,
        float y,
        float w,
        float h,
        bool primary = false)
    {
        var b = UiKit.Button(p, label, x, y, w, h, theme, null, primary ? Teal : Color.white);
        b.name = name;
        var t = b.GetComponentInChildren<TextMeshProUGUI>(true);
        t.font = font;
        t.enableAutoSizing = false;
        t.fontSize = 17;
        t.color = primary ? Color.white : Teal;
        t.alignment = TextAlignmentOptions.Center;
        if (primary)
        {
            var sh = b.gameObject.AddComponent<Shadow>();
            sh.effectColor = new Color32(6, 99, 95, 255);
            sh.effectDistance = new Vector2(0, -3);
        }
        else
            Edge(b.image);
        return b;
    }

    static TMP_InputField Input(
        Transform p,
        string name,
        string label,
        float x,
        float y,
        float w,
        bool secret = false,
        int limit = 160)
    {
        Text(p, name + " label", label, x, y, w, 24, 15, true);
        var input = UiKit.Input(p, label, x, y + 30, w, theme, secret);
        input.name = name;
        input.characterLimit = limit;
        Edge(input.GetComponent<Image>());
        foreach (var t in input.GetComponentsInChildren<TextMeshProUGUI>(true))
        {
            t.font = font;
            t.enableAutoSizing = false;
            t.fontSize = 17;
            t.alignment = TextAlignmentOptions.MidlineLeft;
        }
        return input;
    }

    static Transform Body(UiScreen s) => s.scrolls[0].content;

    static UiScreen Page(string title, string subtitle, float height = 760)
    {
        var go = new GameObject("Student screen", typeof(RectTransform), typeof(UiScreen));
        var s = go.GetComponent<UiScreen>();
        Stretch((RectTransform)go.transform);
        var scroll = UiKit.Scroll(go.transform, 0, 0, 1184, 560, height, out var content);
        Stretch((RectTransform)scroll.transform);
        Stretch(scroll.viewport);
        scroll.scrollSensitivity = 45;
        s.scrolls = new[] { scroll };
        s.content = content;
        s.texts = new[] {
            Text(content, "Heading", title, 0, 0, 970, 56, 36, true),
            Text(content, "Subtitle", subtitle, 0, 65, 1160, 50, 18, false, Muted),
            Text(content, "Status", "", 0, 118, 1160, 58, 17)
            };
        s.buttons = Array.Empty<Button>();
        s.inputs = Array.Empty<TMP_InputField>();
        s.images = Array.Empty<Image>();
        return s;
    }

    static void Grid(UiScreen s, float y)
    {
        s.content = UiKit.Rect("Cards from API", Body(s), 0, y, 1184, 400);
        var grid = s.content.gameObject.AddComponent<GridLayoutGroup>();
        grid.cellSize = new Vector2(370, 172);
        grid.spacing = new Vector2(32, 18);
        grid.constraint = GridLayoutGroup.Constraint.FixedColumnCount;
        grid.constraintCount = 3;
        grid.childAlignment = TextAnchor.UpperLeft;
        s.emptyState = Text(
            Body(s),
            "Empty state",
            "Chưa có nội dung. Bạn có thể quay lại hoặc thử tải lại.",
            0,
            y,
            1120,
            80,
            20,
            false,
            Muted).gameObject;
    }

    static UiScreen Save(string name, Func<UiScreen> create)
    {
        var path = Folder + "/" + name + ".prefab";
        var existing = AssetDatabase.LoadAssetAtPath<UiScreen>(path);
        if (existing)
            return existing;
        var s = create();
        s.name = name;
        var result = PrefabUtility.SaveAsPrefabAsset(s.gameObject, path).GetComponent<UiScreen>();
        UnityEngine.Object.DestroyImmediate(s.gameObject);
        return result;
    }

    static StudentCardView CardTemplate()
    {
        string path = Folder + "/StudentContentCard.prefab";
        var existing = AssetDatabase.LoadAssetAtPath<StudentCardView>(path);
        if (existing)
            return existing;
        var image = Panel(null, "StudentContentCard", 0, 0, 370, 172, Color.white);
        Edge(image);
        var c = image.gameObject.AddComponent<StudentCardView>();
        c.badge = Text(image.transform, "Badge", "LỚP CỦA BẠN", 18, 12, 334, 22, 11, true, Teal);
        c.title = Text(image.transform, "Title", "Tên nội dung từ API", 18, 40, 334, 34, 23, true);
        c.details = Text(image.transform, "Details", "Mô tả từ API", 18, 78, 334, 42, 14, false, Muted);
        c.action = Button(image.transform, "Open", "Mở →", 18, 126, 334, 34, true);
        var saved = PrefabUtility.SaveAsPrefabAsset(image.gameObject, path).GetComponent<StudentCardView>();
        UnityEngine.Object.DestroyImmediate(image.gameObject);
        return saved;
    }

    static UiScreen Entry()
    {
        var s = Page("", "", 760);
        var p = Body(s);
        foreach (var t in s.texts)
            t.gameObject.SetActive(false);
        Text(p, "Eyebrow", "MỖI NGÀY THÊM MỘT ĐIỀU HAY", 0, 76, 650, 28, 13, true, Teal);
        Text(p, "Hero title", "Học mà chơi.\nChơi mà nhớ.", 0, 130, 710, 175, 66, true);
        Text(
            p,
            "Hero description",
            "Khám phá kiến thức qua những câu hỏi thú vị.\nMột bộ câu hỏi, nhiều cách để thử sức.",
            0,
            333,
            690,
            84,
            23,
            false,
            Muted);
        s.buttons = new[] {
            Button(p, "Student login", "Tôi là học sinh →", 0, 459, 300, 60, true),
            Button(p, "Student register", "Tạo tài khoản", 0, 548, 250, 48),
            Button(p, "Teacher CMS", "Dành cho giáo viên", 320, 459, 280, 60),
            Button(p, "Admin CMS", "Dành cho Admin", 866, 674, 280, 44)
            };
        var art = Panel(p, "Owl artwork", 760, 55, 390, 540, new Color32(235, 248, 241, 255));
        var portrait = Panel(art.transform, "Owl", 30, 40, 330, 300, Color.white);
        portrait.sprite = owl;
        portrait.type = Image.Type.Simple;
        portrait.preserveAspect = true;
        Text(art.transform, "Art text", "Tò mò một chút.\nBiết thêm thật nhiều.", 28, 360, 334, 100, 29, true);
        return s;
    }

    static UiScreen Classes()
    {
        var s = Page("Lớp của tôi", "Học cùng lớp của bạn.");
        var p = Body(s);
        s.texts[0].rectTransform.sizeDelta = new Vector2(620, 56);
        Rect(s.texts[2], 0, 218, 1180, 44);
        s.inputs = new[] { UiKit.Input(p, "Nhập mã lớp", 0, 145, 350, theme) };
        s.inputs[0].name = "Class code";
        s.inputs[0].characterLimit = 10;
        foreach (var t in s.inputs[0].GetComponentsInChildren<TextMeshProUGUI>(true))
        {
            t.font = font;
            t.fontSize = 18;
        }
        s.buttons = new[] {
            Button(p, "Curriculum", "Giáo trình", 710, 0, 150, 44),
            Button(p, "History", "Lịch sử", 874, 0, 130, 44),
            Button(p, "Logout", "Đăng xuất", 1018, 0, 160, 44),
            Button(p, "Join", "Tham gia lớp", 368, 145, 220, 52, true)
            };
        Grid(s, 283);
        s.emptyState.GetComponent<TextMeshProUGUI>().text = "Bạn chưa tham gia lớp nào. Nhập mã lớp do giáo viên chia sẻ để bắt đầu.";
        return s;
    }

    static UiScreen Sets()
    {
        var s = Page("Bộ câu hỏi của lớp", "Chọn một bộ để luyện tập.");
        s.buttons = new[] { Button(Body(s), "Back", "Lớp của tôi", 1000, 0, 180, 44) };
        Grid(s, 180);
        return s;
    }

    static Sprite ImportCover(string name)
    {
        string folder = "Assets/_Game/Art/Practice";
        Directory.CreateDirectory(folder);
        string target = folder + "/" + name + ".png";
        if (!File.Exists(target))
            File.Copy("Backend/public/practice/art/" + name + "-cover.png", target);
        AssetDatabase.ImportAsset(target);
        var importer = (TextureImporter)AssetImporter.GetAtPath(target);
        importer.textureType = TextureImporterType.Sprite;
        importer.spriteImportMode = SpriteImportMode.Single;
        importer.mipmapEnabled = false;
        importer.maxTextureSize = 1024;
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Sprite>(target);
    }

    static UiScreen Chooser()
    {
        var s = Page("Bạn muốn chơi theo cách nào?", "Bộ câu hỏi của bạn", 650);
        var p = Body(s);
        s.texts[0].fontSize = 32;
        s.texts[0].rectTransform.sizeDelta = new Vector2(980, 56);
        s.texts[2].gameObject.SetActive(false);
        string[] titles = { "Classic", "Knowledge Defense", "Monster Brawl" },
            names = { "classic", "defense", "brawl" };
        for (int i = 0; i < 3; i++)
        {
            var b = Button(p, "Family " + i, titles[i], i * 402, 135, 370, 238);
            b.image.color = Border;
            Panel(b.transform, "White face", 3, 3, 364, 232, Color.white);
            var image = Panel(b.transform, "Cover", 4, 4, 362, 155, Color.white);
            image.sprite = ImportCover(names[i]);
            image.type = Image.Type.Simple;
            var title = b.GetComponentInChildren<TextMeshProUGUI>(true);
            Rect(title, 18, 174, 334, 32);
            title.fontSize = 23;
            title.fontStyle = FontStyles.Bold;
            title.color = Ink;
            title.alignment = TextAlignmentOptions.MidlineLeft;
            title.transform.SetAsLastSibling();
            Text(
                b.transform,
                "Description",
                i == 0 ? "3 dạng câu hỏi" : "Phiêu lưu cùng kiến thức",
                18,
                211,
                330,
                22,
                14,
                false,
                Muted);
        }
        var launch = Panel(p, "Launch panel", 0, 405, 1174, 189, Color.white);
        Edge(launch);
        var kind = Text(p, "Selected mode", "Classic", 24, 433, 245, 58, 25, true);
        var status = Text(p, "Availability", "Chọn dạng câu hỏi và bắt đầu.", 24, 524, 810, 52, 16, false, Muted);
        s.texts = s.texts.Concat(new[] { kind, status }).ToArray();
        var options = UiKit.Rect("Classic options", p, 285, 431, 858, 68);
        string[] types = { "Classic Quiz", "Đúng / Sai", "Ghép cặp" };
        for (int i = 0; i < 3; i++)
            Button(options, "Classic " + i, types[i], i * 280, 0, 265, 62);
        s.buttons = new[] {
            Button(p, "Back", "Về bộ câu hỏi", 1000, 0, 180, 44),
            Button(p, "Play", "Chơi Classic Quiz", 862, 522, 288, 52, true)
            };
        return s;
    }

    static UiScreen History()
    {
        var s = Page("Lịch sử luyện tập", "Các lượt trả lời đã được lưu.");
        s.buttons = new[] {
            Button(Body(s), "History type", "Giáo trình", 790, 0, 180, 44),
            Button(Body(s), "Back", "Về học tập", 990, 0, 190, 44),
            Button(Body(s), "Next page", "Trang tiếp", 990, 125, 190, 44)
            };
        Grid(s, 199);
        s.emptyState.GetComponent<TextMeshProUGUI>().text = "Chưa có lượt học trong phần lịch sử này.";
        return s;
    }

    static UiScreen Results()
    {
        var s = Page("Hoàn thành lượt luyện tập!", "Tên bộ câu hỏi", 805);
        var p = Body(s);
        Rect(s.texts[0], 220, 174, 744, 58);
        s.texts[0].alignment = TextAlignmentOptions.Center;
        s.texts[0].fontSize = 32;
        Rect(s.texts[1], 220, 239, 744, 44);
        s.texts[1].alignment = TextAlignmentOptions.Center;
        Rect(s.texts[2], 100, 474, 984, 56);
        s.texts[2].alignment = TextAlignmentOptions.Center;
        var image = Panel(p, "Companion", 492, 12, 200, 150, Color.white);
        image.sprite = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentPathCompanion.png");
        image.type = Image.Type.Simple;
        image.preserveAspect = true;
        var companion = image.gameObject.AddComponent<OwlCompanion>();
        companion.artwork = image;
        companion.motionRoot = image.rectTransform;
        companion.question = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/OwlQuestion.png");
        companion.correct = image.sprite;
        companion.encourage = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/OwlEncourage.png");
        companion.previewMood = OwlCompanion.Mood.Correct;
        var texts = new List<TextMeshProUGUI>(s.texts);
        string[] labels = { "CHÍNH XÁC", "ĐƠN VỊ ĐÚNG", "LƯỢT CÂU ĐÃ NỘP" };
        Color[] colors = {
            new Color32(232, 249, 241, 255),
            new Color32(255, 246, 217, 255),
            new Color32(231, 244, 253, 255)
            };
        for (int i = 0; i < 3; i++)
        {
            var card = Panel(p, "Statistic " + i, 222 + i * 250, 321, 238, 110, colors[i]);
            Edge(card);
            Text(
                card.transform,
                "Label",
                labels[i],
                12,
                12,
                214,
                24,
                12,
                true,
                Muted).alignment = TextAlignmentOptions.Center;
            var value = Text(card.transform, "Value", "0", 12, 45, 214, 48, 32, true);
            value.alignment = TextAlignmentOptions.Center;
            texts.Add(value);
        }
        texts.Add(Text(p, "State", "", 150, 713, 884, 50, 16, false, Muted));
        s.texts = texts.ToArray();
        s.buttons = new[] {
            Button(p, "Review", "Ôn câu sai", 110, 563, 310, 54),
            Button(p, "Replay", "Chơi lại bộ này", 438, 563, 310, 54, true),
            Button(p, "Back", "Trở về bộ câu hỏi", 766, 563, 310, 54),
            Button(p, "Resume", "Tiếp tục lượt còn dở", 438, 641, 310, 52, true)
            };
        Text(
            p,
            "Practice scope",
            "Luyện tập không cộng điểm, sao hoặc mở khóa giáo trình.",
            150,
            778,
            884,
            24,
            14,
            false,
            Muted);
        return s;
    }

    static UiScreen Review()
    {
        var s = Page("Cùng ôn lại nhé", "Chỉ đọc các câu đã được chấm", 600);
        var p = Body(s);
        var count = Text(p, "Review index", "Câu cần ôn", 0, 121, 700, 30, 17, true, Teal);
        var box = Panel(p, "Explanation card", 0, 170, 1174, 315, Color.white);
        Edge(box);
        var scroll = UiKit.Scroll(box.transform, 24, 18, 1126, 278, 278, out var body);
        var text = Text(body, "Saved correction", "", 0, 0, 1116, 278, 22);
        text.overflowMode = TextOverflowModes.Overflow;
        s.scrolls = new[] { s.scrolls[0], scroll };
        s.texts = s.texts.Concat(new[] { count, text }).ToArray();
        s.buttons = new[] {
            Button(p, "Back", "Về kết quả", 970, 0, 210, 44),
            Button(p, "Previous", "← Câu trước", 0, 512, 210, 48),
            Button(p, "Next", "Câu tiếp →", 960, 512, 210, 48, true)
            };
        return s;
    }

    static UiScreen Form(
        string title,
        string subtitle,
        string[] labels,
        bool[] secret,
        string submit,
        float height = 900)
    {
        var s = Page(title, subtitle, height);
        var p = Body(s);
        Rect(s.texts[0], 64, 8, 1056, 56);
        Rect(s.texts[1], 64, 74, 1056, 64);
        Rect(s.texts[2], 64, 145, 1056, 78);
        var fields = new List<TMP_InputField>();
        for (int i = 0; i < labels.Length; i++)
            fields.Add(
                Input(
                    p,
                    labels[i].Contains("liên kết") ? "Email link" : "Field " + i,
                    labels[i],
                    64,
                    248 + i * 103,
                    1056,
                    secret[i],
                    secret[i] ? 200 : labels[i].Contains("liên kết") ? 512 : 254));
        s.inputs = fields.ToArray();
        s.buttons = new[] {
            Button(p, "Submit", submit, 64, 265 + labels.Length * 103, 1056, 54, true),
            Button(p, "Back", "← Quay lại", 64, 346 + labels.Length * 103, 300, 44)
            };
        return s;
    }

    static UiScreen Account()
    {
        var s = Page("Tài khoản của bạn", "Tên đăng nhập · Học sinh", 1535);
        var p = Body(s);
        var fields = new List<TMP_InputField>();
        var buttons = new List<Button>();
        fields.Add(Input(p, "Display name", "Tên hiển thị", 0, 165, 720));
        buttons.Add(Button(p, "Save name", "Lưu tên", 756, 195, 420, 52, true));
        Text(p, "Password heading", "Đổi mật khẩu", 0, 285, 1056, 38, 26, true);
        Text(
            p,
            "Password policy",
            "Sau khi đổi, mọi thiết bị sẽ đăng xuất. Mật khẩu mới cần 12–72 ký tự, tối đa 72 byte UTF-8.",
            0,
            335,
            1150,
            48,
            16,
            false,
            Muted);
        fields.Add(Input(p, "Current password", "Mật khẩu hiện tại", 0, 405, 560, true));
        fields.Add(Input(p, "New password", "Mật khẩu mới", 608, 405, 560, true));
        fields.Add(Input(p, "Password confirmation", "Xác nhận mật khẩu mới", 0, 512, 720, true));
        buttons.Add(Button(p, "Change password", "Đổi mật khẩu", 756, 542, 420, 52, true));
        Text(p, "Email heading", "Email khôi phục", 0, 650, 1150, 38, 26, true);
        var emailState = Text(p, "Email state", "Chưa có email đã xác minh.", 0, 704, 1150, 70, 17, false, Muted);
        s.texts = s.texts.Concat(new[] { emailState }).ToArray();
        fields.Add(Input(p, "Email", "Email cần xác minh", 0, 805, 560));
        fields.Add(Input(p, "Email password", "Mật khẩu hiện tại để xác minh email", 608, 805, 560, true));
        buttons.Add(Button(p, "Send email", "Gửi liên kết xác minh", 0, 915, 560, 52, true));
        buttons.Add(Button(p, "Verify email", "Tôi đã có liên kết xác minh", 608, 915, 560, 52));
        Text(
            p,
            "Email help",
            "Mở thư trong ứng dụng email của bạn rồi dán liên kết vào màn xác minh. Nếu chưa có dịch vụ gửi thư, email chưa thể hoạt động thực tế.",
            0,
            1005,
            1150,
            80,
            17,
            false,
            Muted);
        buttons.Add(Button(p, "Back", "Về học tập", 0, 1160, 560, 52));
        buttons.Add(Button(p, "Logout", "Đăng xuất", 608, 1160, 560, 52));
        s.inputs = fields.ToArray();
        s.buttons = buttons.ToArray();
        return s;
    }

    static UiScreen Bind(LearningPathView view, string key, UiScreen template)
    {
        var registry = view.GetComponent<LearningSceneScreens>();
        var found = registry.bindings.FirstOrDefault(b => b.key == key && b.template == template);
        if (found != null)
        {
            Need(found.instance, "Missing authored instance " + key);
            return found.instance;
        }
        var shell = view.GetComponentInChildren<UiShell>(true);
        var instance = ((GameObject)PrefabUtility.InstantiatePrefab(
            template.gameObject,
            shell.body)).GetComponent<UiScreen>();
        instance.name = key + " — " + template.name;
        instance.gameObject.SetActive(false);
        registry.bindings.Add(new LearningSceneScreens.Binding { key = key, template = template, instance = instance });
        return instance;
    }

    static GameObject Arcade(Scene main, bool defense)
    {
        string name = defense ? "Student Knowledge Defense" : "Student Monster Brawl";
        var existing = main.GetRootGameObjects().FirstOrDefault(g => g.name == name);
        if (existing)
            return existing;
        string path = "Assets/_Game/Scenes/"
            + (defense ? "KnowledgeDefensePrototype" : "MonsterBrawlPrototype")
            + ".unity";
        var loaded = SceneManager.GetSceneByPath(path);
        bool alreadyLoaded = loaded.IsValid() && loaded.isLoaded;
        if (!alreadyLoaded)
            loaded = EditorSceneManager.OpenScene(path, OpenSceneMode.Additive);
        try
        {
            var source = loaded.GetRootGameObjects().First(g => defense
                ? g.GetComponent<GameGiaoDuc.KnowledgeDefense.KnowledgeDefenseScreen>() != null
                : g.GetComponent<GameGiaoDuc.MonsterBrawl.MonsterBrawlScreen>() != null);
            var copy = UnityEngine.Object.Instantiate(source);
            copy.name = name;
            SceneManager.MoveGameObjectToScene(copy, main);
            copy.SetActive(false);
            var layout = copy.GetComponentInChildren<AuthoredUiLayout>(true);
            layout.authoring = true;
            layout.BeginPass();
            var exit = Button(
                layout.root,
                "Native return to set",
                "Trở về bộ câu hỏi",
                defense ? 1370 : 1015,
                defense ? 849 : 659,
                defense ? 210 : 228,
                defense ? 38 : 43);
            layout.authoring = false;
            var host = copy.AddComponent<StudentArcadeHost>();
            host.exit = exit;
            return copy;
        }
        finally
        {
            if (!alreadyLoaded)
                EditorSceneManager.CloseScene(loaded, true);
            SceneManager.SetActiveScene(main);
        }
    }

    [MenuItem("GameGiaoDuc/Student/Author Unified Student Screens")]
    public static void Apply()
    {
        Need(!Application.isPlaying, "Stop Play before authoring.");
        var scene = SceneManager.GetActiveScene();
        Need(scene.path == "Assets/_Game/Scenes/LearningPath.unity", "Open LearningPath first.");
        Need(!scene.isDirty, "Save your scene changes before authoring.");
        Directory.CreateDirectory(Evidence + "backups");
        Directory.CreateDirectory(Folder);
        string backup = Evidence + "backups/LearningPath.before.unity";
        if (!File.Exists(backup))
            File.Copy(scene.path, backup);
        theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>("Assets/_Game/UI/Fonts/StudentWebSans.asset");
        rounded = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentCardRounded.png");
        owl = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/_Game/UI/StudentOwl.png");
        Need(theme && font && rounded && owl, "Latest student visual assets missing.");
        var controller = UnityEngine.Object.FindFirstObjectByType<LearningPathController>();
        var view = controller.view;
        var w = view.GetComponent<StudentWorkspaceView>();
        if (!w)
            w = view.gameObject.AddComponent<StudentWorkspaceView>();
        w.learning = view;
        controller.workspace = w;
        w.cardPrefab = CardTemplate();
        w.entry = Save("StudentEntry", Entry);
        w.classes = Save("StudentClasses", Classes);
        w.sets = Save("StudentSets", Sets);
        w.chooser = Save("StudentGameChooser", Chooser);
        w.history = Save("StudentHistory", History);
        w.results = Save("StudentPracticeResults", Results);
        w.review = Save("StudentWrongReview", Review);
        w.account = Save("StudentAccount", Account);
        w.register = Save(
            "StudentRegister",
            () => Form(
                "Bắt đầu hành trình mới",
                "Tạo tài khoản học sinh. Email tùy chọn, cần xác minh để khôi phục.",
                new[] { "Tên đăng nhập", "Tên hiển thị", "Email tùy chọn", "Mật khẩu", "Xác nhận mật khẩu" },
                new[] { false, false, false, true, true },
                "Tạo tài khoản",
                1110));
        w.recovery = Save("StudentRecovery", () =>
        {
            var s = Form(
                "Quên mật khẩu",
                "Nhập tên đăng nhập hoặc email đã xác minh. Phản hồi luôn giống nhau để bảo vệ tài khoản.",
                new[] { "Tên đăng nhập hoặc email" },
                new[] { false },
                "Gửi hướng dẫn khôi phục",
                780);
            s.buttons = s.buttons.Concat(
                new[] { Button(Body(s), "Reset link", "Tôi đã có liên kết đặt lại", 64, 538, 1056, 50) }).ToArray();
            return s;
        });
        w.emailVerify = Save(
            "StudentEmailVerify",
            () => Form(
                "Xác minh email",
                "Dán liên kết từ thư và xác nhận. Liên kết dùng một lần, hạn 24 giờ.",
                new[] { "Dán liên kết xác minh" },
                new[] { false },
                "Xác minh email",
                720));
        w.passwordReset = Save(
            "StudentPasswordReset",
            () => Form(
                "Đặt lại mật khẩu",
                "Dán liên kết từ thư. Sau khi đặt lại, mọi thiết bị sẽ đăng xuất.",
                new[] { "Dán liên kết đặt lại", "Mật khẩu mới", "Xác nhận mật khẩu mới" },
                new[] { false, true, true },
                "Đặt lại mật khẩu",
                930));
        var specs = new[] {
            ("student-entry", w.entry),
            ("student-classes", w.classes),
            ("student-sets", w.sets),
            ("student-games", w.chooser),
            ("student-history", w.history),
            ("student-practice-results", w.results),
            ("student-review", w.review),
            ("student-account", w.account),
            ("student-register", w.register),
            ("student-forgot", w.recovery),
            ("student-verify", w.emailVerify),
            ("student-reset", w.passwordReset)
            };
        foreach (var spec in specs)
            Bind(view, spec.Item1, spec.Item2);
        var chooser = Bind(view, "student-games", w.chooser);
        w.familyButtons = Enumerable.Range(0, 3)
            .Select(i => chooser.GetComponentsInChildren<Button>(true).Single(b => b.name == "Family " + i))
            .ToArray();
        w.familyBorders = w.familyButtons.Select(b => b.image).ToArray();
        w.classicButtons = Enumerable.Range(0, 3)
            .Select(i => chooser.GetComponentsInChildren<Button>(true).Single(b => b.name == "Classic " + i))
            .ToArray();
        w.classicOptions = chooser.GetComponentsInChildren<RectTransform>(true).Single(t => t.name == "Classic options").gameObject;
        w.defenseRoot = Arcade(scene, true);
        w.brawlRoot = Arcade(scene, false);
        foreach (var binding in view.GetComponent<LearningSceneScreens>().bindings)
            binding.instance.gameObject.SetActive(binding.key == "student-entry");
        foreach (var c in new Component[] { w, controller, view.GetComponent<LearningSceneScreens>() })
        {
            EditorUtility.SetDirty(c);
            if (PrefabUtility.IsPartOfPrefabInstance(c))
                PrefabUtility.RecordPrefabInstancePropertyModifications(c);
        }
        EditorSceneManager.MarkSceneDirty(scene);
        EditorSceneManager.SaveScene(scene);
        AssetDatabase.SaveAssets();
        Check();
        Debug.Log("UNIFIED_STUDENT_AUTHORED");
    }

    [MenuItem("GameGiaoDuc/Student/Check Unified Student Screens")]
    public static void Check()
    {
        var w = UnityEngine.Object.FindFirstObjectByType<StudentWorkspaceView>();
        Need(w, "Unified workspace missing.");
        var registry = w.learning.GetComponent<LearningSceneScreens>();
        Need(
            registry.bindings.Count(b => b.key.StartsWith("student-")) == 12,
            "Expected twelve native student screens.");
        Need(w.familyButtons.Length == 3 && w.classicButtons.Length == 3, "Chooser bindings missing.");
        Need(w.defenseRoot && w.brawlRoot, "Arcade roots missing.");
        Need(!w.defenseRoot.activeSelf && !w.brawlRoot.activeSelf, "Arcades must begin inactive.");
        foreach (var binding in registry.bindings)
            Need(binding.instance, "Missing scene screen " + binding.key);
        Need(StudentPracticeRules.Password("secure-test-password"), "Password validation");
        Need(!StudentPracticeRules.Password(new string('ệ', 25)), "UTF8 byte limit");
        string token = new string('a', 64);
        Need(
            StudentPracticeRules.EmailToken(
                "http://localhost:3100/cms/#email/verify/" + token,
                "http://localhost:3100/api/v1",
                "verify",
                out _),
            "Mail link parse");
        Need(
            !StudentPracticeRules.EmailToken(
                "http://untrusted.invalid/cms/#email/verify/" + token,
                "http://localhost:3100/api/v1",
                "verify",
                out _),
            "Mail link origin");
        Directory.CreateDirectory(Evidence);
        File.WriteAllText(
            Evidence + "authoring.txt",
            "PASS twelve authored student screens, three illustrated families, native arcade roots, password/link guards\n"
                + DateTime.UtcNow.ToString("o"));
        Debug.Log("UNIFIED_STUDENT_AUTHORING_PASS");
    }
}
