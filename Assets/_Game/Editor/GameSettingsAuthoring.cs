using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using GameGiaoDuc.KnowledgeDefense;
using GameGiaoDuc.MonsterBrawl;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

public static class GameSettingsAuthoring
{
    public const string Evidence = "production/qa/evidence/game-settings/";
    static LearningTheme theme;
    static readonly Color Ink = new Color32(36, 63, 73, 255), Teal = new Color32(8, 125, 122, 255);

    static RectTransform Rect(string name, Transform parent, float x, float y, float w, float h)
    {
        var r = new GameObject(name, typeof(RectTransform)).GetComponent<RectTransform>();
        r.SetParent(parent, false);
        r.anchorMin = r.anchorMax = new Vector2(0, 1);
        r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(x, -y);
        r.sizeDelta = new Vector2(w, h);
        return r;
    }

    static Image Panel(string name, Transform parent, float x, float y, float w, float h, Color color)
    {
        var r = Rect(name, parent, x, y, w, h);
        var i = r.gameObject.AddComponent<Image>();
        i.color = color;
        i.sprite = theme.rounded;
        i.type = Image.Type.Sliced;
        return i;
    }

    static TextMeshProUGUI Text(string value, Transform parent, float x, float y, float w, float h, int size)
    {
        var r = Rect(value, parent, x, y, w, h);
        var t = r.gameObject.AddComponent<TextMeshProUGUI>();
        t.font = theme.font;
        t.text = value;
        t.fontSize = size;
        t.color = Ink;
        t.raycastTarget = false;
        return t;
    }

    static void Highlight(Selectable control)
    {
        var r = Rect("Interaction highlight", control.transform, 0, 0, 1, 1);
        r.anchorMin = Vector2.zero;
        r.anchorMax = Vector2.one;
        r.offsetMin = r.offsetMax = Vector2.zero;
        r.gameObject.AddComponent<LayoutElement>().ignoreLayout = true;
        var frame = r.gameObject.AddComponent<InteractionFrame>();
        frame.color = new Color32(255, 207, 76, 255);
        frame.raycastTarget = false;
        frame.enabled = false;
        var h = control.gameObject.AddComponent<InteractionHighlight>();
        h.control = control;
        h.frame = frame;
    }

    static Button Button(string label, Transform parent, float x, float y, float w, float h)
    {
        var image = Panel(label, parent, x, y, w, h, Teal);
        var b = image.gameObject.AddComponent<Button>();
        b.targetGraphic = image;
        var text = Text(label, image.transform, 8, 4, w - 16, h - 8, 20);
        text.color = Color.white;
        text.alignment = TextAlignmentOptions.Center;
        Highlight(b);
        return b;
    }

    static Slider Slider(string label, Transform parent, float y, out TextMeshProUGUI value)
    {
        Text(label, parent, 40, y, 400, 30, 22);
        value = Text("100%", parent, 505, y, 95, 30, 22);
        value.alignment = TextAlignmentOptions.Right;
        var root = Rect(label + " slider", parent, 40, y + 34, 560, 38);
        var hit = root.gameObject.AddComponent<Image>();
        hit.color = Color.clear;
        var slider = root.gameObject.AddComponent<Slider>();
        var track = Panel("Track", root, 0, 15, 560, 8, new Color32(213, 230, 227, 255));
        track.raycastTarget = false;
        var fill = Panel("Fill", root, 0, 15, 560, 8, Teal);
        fill.raycastTarget = false;
        fill.rectTransform.sizeDelta = new Vector2(0, 8);
        var handle = Panel("Handle", root, 0, 7, 24, 24, Teal);
        handle.sprite = theme.circle;
        handle.type = Image.Type.Simple;
        handle.rectTransform.pivot = new Vector2(.5f, .5f);
        handle.rectTransform.anchorMin = new Vector2(0, .5f);
        handle.rectTransform.anchorMax = new Vector2(0, .5f);
        handle.rectTransform.anchoredPosition = Vector2.zero;
        slider.fillRect = fill.rectTransform;
        slider.handleRect = handle.rectTransform;
        slider.targetGraphic = handle;
        slider.minValue = 0;
        slider.maxValue = 1;
        slider.value = 1;
        Highlight(slider);
        return slider;
    }

    static void RepairSlider(Slider slider)
    {
        var root = (RectTransform)slider.transform;
        var fillArea = root.Find("Fill area") as RectTransform;
        if (!fillArea)
            fillArea = Rect("Fill area", root, 0, 15, 560, 8);
        var handleArea = root.Find("Handle area") as RectTransform;
        if (!handleArea)
            handleArea = Rect("Handle area", root, 0, 7, 560, 24);
        slider.fillRect.SetParent(fillArea, false);
        slider.fillRect.anchorMin = Vector2.zero;
        slider.fillRect.anchorMax = Vector2.one;
        slider.fillRect.anchoredPosition = Vector2.zero;
        slider.fillRect.sizeDelta = Vector2.zero;
        slider.handleRect.SetParent(handleArea, false);
        slider.handleRect.anchorMin = new Vector2(0, 0);
        slider.handleRect.anchorMax = new Vector2(0, 1);
        slider.handleRect.pivot = new Vector2(.5f, .5f);
        slider.handleRect.anchoredPosition = Vector2.zero;
        slider.handleRect.sizeDelta = new Vector2(24, 0);
    }

    static string AudioRefs() => string.Join(
        "\n",
        UnityEngine.Object.FindObjectsByType<MonoBehaviour>(
            FindObjectsInactive.Include,
            FindObjectsSortMode.None).Where(m => m is DefenseFeedback || m is LessonAudio).Select(m =>
    {
        var s = new SerializedObject(m);
        var p = s.GetIterator();
        var names = "";
        while (p.Next(true))
            if (p.propertyType == SerializedPropertyType.ObjectReference && p.objectReferenceValue is AudioClip)
                names += p.propertyPath + "=" + AssetDatabase.GetAssetPath(p.objectReferenceValue) + ";";
        return m.GetType().Name + names;
    }).OrderBy(x => x));

    [MenuItem("GameGiaoDuc/UI/Install Game Audio Settings")]
    public static void Install()
    {
        if (EditorApplication.isPlaying || EditorSceneManager.GetActiveScene().isDirty)
            throw new Exception("Save scene and stop Play before installing settings");
        Directory.CreateDirectory(Evidence);
        foreach (var path in InteractionHighlightAuthoring.Scenes)
        {
            var backup = Evidence + "backups/" + Path.GetFileName(path);
            Directory.CreateDirectory(Path.GetDirectoryName(backup));
            if (!File.Exists(backup))
                File.Copy(path, backup);
            var scene = EditorSceneManager.OpenScene(path);
            string before = AudioRefs();
            var settings = UnityEngine.Object.FindFirstObjectByType<GameSettingsPanel>();
            if (!settings)
            {
                var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                var defense = UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>(FindObjectsInactive.Include);
                var brawl = UnityEngine.Object.FindFirstObjectByType<MonsterBrawlScreen>(FindObjectsInactive.Include);
                theme = view ? view.theme : defense ? defense.theme : brawl.theme;
                var go = new GameObject(
                    "Game Settings",
                    typeof(RectTransform),
                    typeof(Canvas),
                    typeof(CanvasScaler),
                    typeof(GraphicRaycaster),
                    typeof(GameSettingsPanel));
                var canvas = go.GetComponent<Canvas>();
                canvas.renderMode = RenderMode.ScreenSpaceOverlay;
                canvas.sortingOrder = 1000;
                var scaler = go.GetComponent<CanvasScaler>();
                scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
                scaler.referenceResolution = new Vector2(1280, 720);
                scaler.matchWidthOrHeight = .5f;
                settings = go.GetComponent<GameSettingsPanel>();
                settings.shortcut = Button("Cài đặt", go.transform, 0, 0, 150, 38);
                var sr = (RectTransform)settings.shortcut.transform;
                sr.anchorMin = sr.anchorMax = Vector2.one;
                sr.pivot = Vector2.one;
                sr.anchoredPosition = new Vector2(-24, -90);
                settings.brawlShortcut = settings.shortcut.gameObject;
                settings.brawlRoot = brawl ? brawl.gameObject : null;
                var shade = Panel("Settings dialog", go.transform, 0, 0, 1, 1, new Color(0, 0, 0, .38f));
                shade.sprite = null;
                var rt = shade.rectTransform;
                rt.anchorMin = Vector2.zero;
                rt.anchorMax = Vector2.one;
                rt.offsetMin = rt.offsetMax = Vector2.zero;
                settings.dialog = shade.gameObject;
                var box = Panel("Audio settings card", shade.transform, 0, 0, 640, 530, Color.white);
                var br = box.rectTransform;
                br.anchorMin = br.anchorMax = new Vector2(.5f, .5f);
                br.pivot = new Vector2(.5f, .5f);
                br.anchoredPosition = Vector2.zero;
                Text("Cài đặt âm thanh", box.transform, 40, 24, 560, 38, 30);
                Text("Điều chỉnh trực tiếp; thiết lập được lưu trên thiết bị này.", box.transform, 40, 75, 560, 45, 18);
                settings.master = Slider("Âm lượng chung", box.transform, 130, out settings.masterValue);
                settings.music = Slider("Nhạc nền", box.transform, 210, out settings.musicValue);
                settings.sfx = Slider("Âm hiệu ứng", box.transform, 290, out settings.sfxValue);
                settings.motion = Button("Chuyển động: bật", box.transform, 40, 385, 265, 40);
                settings.motionLabel = settings.motion.GetComponentInChildren<TextMeshProUGUI>();
                settings.mute = Button("Tắt tiếng", box.transform, 335, 385, 265, 40);
                settings.muteLabel = settings.mute.GetComponentInChildren<TextMeshProUGUI>();
                settings.done = Button("Xong", box.transform, 460, 455, 140, 44);
                Text(
                    "Minigame tạm dừng khi mở Cài đặt.\nThời gian giáo trình vẫn tiếp tục.",
                    box.transform,
                    40,
                    445,
                    405,
                    65,
                    17);
                settings.dialog.SetActive(false);
                settings.brawlShortcut.SetActive(false);
                settings.transform.localScale = Vector3.one;
                settings.brawlRoot = null;
                PrefabUtility.SaveAsPrefabAssetAndConnect(
                    go,
                    "Assets/_Game/Prefabs/UI/GameSettings.prefab",
                    InteractionMode.AutomatedAction);
            }
            if (PrefabUtility.IsPartOfPrefabInstance(settings.gameObject))
                PrefabUtility.UnpackPrefabInstance(
                    settings.gameObject,
                    PrefabUnpackMode.Completely,
                    InteractionMode.AutomatedAction);
            var focusControls = new Selectable[] {
                settings.master,
                settings.music,
                settings.sfx,
                settings.motion,
                settings.mute,
                settings.done
                };
            for (int i = 0; i < focusControls.Length; i++)
            {
                var nav = focusControls[i].navigation;
                nav.mode = Navigation.Mode.Explicit;
                nav.selectOnUp = focusControls[(i + focusControls.Length - 1) % focusControls.Length];
                nav.selectOnDown = focusControls[(i + 1) % focusControls.Length];
                nav.selectOnLeft = focusControls[i] is Slider ? null : nav.selectOnUp;
                nav.selectOnRight = focusControls[i] is Slider ? null : nav.selectOnDown;
                focusControls[i].navigation = nav;
            }
            foreach (var slider in new[] { settings.master, settings.music, settings.sfx })
                RepairSlider(slider);
            settings.transform.localScale = Vector3.one;
            settings.brawlRoot = null;
            PrefabUtility.SaveAsPrefabAssetAndConnect(
                settings.gameObject,
                "Assets/_Game/Prefabs/UI/GameSettings.prefab",
                InteractionMode.AutomatedAction);
            var brawlScreen = UnityEngine.Object.FindFirstObjectByType<MonsterBrawlScreen>(FindObjectsInactive.Include);
            settings.brawlRoot = brawlScreen ? brawlScreen.gameObject : null;
            PrefabUtility.RecordPrefabInstancePropertyModifications(settings);
            if (before != AudioRefs())
                throw new Exception("Audio clip assignments changed in " + path);
            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene);
            Check(settings);
        }
        AssetDatabase.SaveAssets();
        File.WriteAllText(
            Evidence + "authoring.txt",
            "PASS authored settings across three scenes; existing clip assignments preserved; three sliders + mute + motion + close; high sorting canvas; highlight controls\n"
                + DateTime.UtcNow.ToString("o"));
    }

    public static void Check(GameSettingsPanel s)
    {
        if (!s
            || !s.dialog
            || !s.master
            || !s.music
            || !s.sfx
            || !s.done
            || !s.mute
            || !s.motion
            || s.GetComponent<Canvas>().sortingOrder < 100)
            throw new Exception("Settings references missing");
        InteractionHighlightAuthoring.Check(s.gameObject);
    }
}
