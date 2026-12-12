using System;
using UnityEngine;
using UnityEngine.UI;
using UnityEditor;
using TMPro;
using GameGiaoDuc.Learning;

public static class MatchingUiSetup
{
    const string Folder = "Assets/_Game/Prefabs/UI/Screens/";

    static void Column(RectTransform parent)
    {
        var layout = parent.gameObject.AddComponent<VerticalLayoutGroup>();
        layout.spacing = 8;
        layout.childControlWidth = true;
        layout.childControlHeight = false;
        layout.childForceExpandWidth = true;
        layout.childForceExpandHeight = false;
    }

    [MenuItem("GameGiaoDuc/UI/Prepare Matching Prefabs")]
    public static void Prepare()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play Mode first.");
        var catalog = AssetDatabase.LoadAssetAtPath<LearningUiCatalog>(Folder + "LearningUiCatalog.asset");
        var theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        var card = AssetDatabase.LoadAssetAtPath<GameObject>(Folder + "MatchingCard.prefab");
        if (!card)
        {
            var go = UnityEngine.Object.Instantiate(
                AssetDatabase.LoadAssetAtPath<GameObject>("Assets/_Game/Prefabs/UI/AnswerButton.prefab"));
            go.name = "MatchingCard";
            ((RectTransform)go.transform).sizeDelta = new Vector2(460, 44);
            var text = go.GetComponentInChildren<TextMeshProUGUI>();
            text.rectTransform.sizeDelta = new Vector2(428, 32);
            text.color = theme.ink;
            text.fontSizeMax = 22;
            text.fontSizeMin = 17;
            text.overflowMode = TextOverflowModes.Ellipsis;
            try
            {
                card = PrefabUtility.SaveAsPrefabAsset(go, Folder + "MatchingCard.prefab");
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(go);
            }
        }
        var screen = AssetDatabase.LoadAssetAtPath<GameObject>(Folder + "MatchingScreen.prefab");
        if (!screen)
        {
            var root = UiKit.Rect("MatchingScreen", null, 0, 0, 1184, 574);
            var s = root.gameObject.AddComponent<UiScreen>();
            var board = root.gameObject.AddComponent<MatchingBoardView>();
            try
            {
                var count = UiKit.Text(root, "Bảng 1 / 5", 0, 0, 300, 46, theme, 30, null, true);
                var score = UiKit.Text(root, "Điểm 0", 340, 0, 650, 46, theme, 23, theme.primary, true);
                var leave = UiKit.Button(root, "Rời bài", 1016, 0, 168, 46, theme, null, theme.muted);
                var timer = UiKit.Text(root, "45 giây", 0, 58, 1184, 34, theme, 22, theme.muted);
                UiKit.Panel("TimerTrack", root, 0, 98, 1184, 10, new Color32(218, 228, 233, 255), theme.rounded);
                var fill = UiKit.Panel("Timer", root, 0, 98, 1184, 10, theme.primary, theme.rounded);
                fill.type = Image.Type.Filled;
                fill.fillMethod = Image.FillMethod.Horizontal;
                fill.fillAmount = 1;
                var scroll = UiKit.Scroll(root, 0, 116, 1184, 50, 50, out var content);
                var details = UiKit.Text(content, "Ghép các thẻ tương ứng.", 0, 0, 1160, 50, theme, 22, null, true);
                details.enableAutoSizing = false;
                UiKit.Text(root, "Cột trái", 0, 168, 460, 28, theme, 20, theme.muted, true);
                UiKit.Text(root, "Cột phải", 724, 168, 460, 28, theme, 20, theme.muted, true);
                var connection = UiKit.Rect(
                    "Connections",
                    root,
                    0,
                    200,
                    1184,
                    312).gameObject.AddComponent<MatchingLines>();
                connection.raycastTarget = false;
                connection.color = theme.primary;
                var left = UiKit.Rect("LeftColumn", root, 0, 200, 460, 312);
                var right = UiKit.Rect("RightColumn", root, 724, 200, 460, 312);
                Column(left);
                Column(right);
                var status = UiKit.Text(root, "Chọn thẻ trái rồi thẻ phải", 0, 524, 770, 50, theme, 20, theme.muted);
                var submit = UiKit.Button(root, "Nộp bảng", 800, 524, 384, 50, theme, null);
                s.texts = new[] { count, score, timer, details };
                s.buttons = new[] { leave };
                s.scrolls = new[] { scroll };
                s.timerFill = fill;
                s.content = left;
                board.leftColumn = left;
                board.rightColumn = right;
                board.cardPrefab = card.GetComponent<Button>();
                board.submit = submit;
                board.summary = status;
                board.details = details;
                board.detailScroll = scroll;
                board.lines = connection;
                board.theme = theme;
                screen = PrefabUtility.SaveAsPrefabAsset(root.gameObject, Folder + "MatchingScreen.prefab");
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(root.gameObject);
            }
        }
        var feedback = AssetDatabase.LoadAssetAtPath<GameObject>(Folder + "MatchingFeedbackScreen.prefab");
        if (!feedback)
        {
            var root = UiKit.Rect("MatchingFeedbackScreen", null, 0, 0, 1184, 574);
            var s = root.gameObject.AddComponent<UiScreen>();
            try
            {
                var title = UiKit.Text(root, "Kết quả ghép cặp", 0, 0, 1184, 74, theme, 38, null, true);
                var summary = UiKit.Text(root, "0 / 4 cặp đúng", 0, 82, 1184, 46, theme, 28);
                var scroll = UiKit.Scroll(root, 0, 140, 1184, 260, 260, out var content);
                var details = UiKit.Text(content, "Đáp án và giải thích", 0, 0, 1160, 260, theme, 24);
                details.enableAutoSizing = false;
                var points = UiKit.Text(root, "+0 điểm", 0, 412, 1184, 58, theme, 25, theme.primary, true);
                var next = UiKit.Button(root, "Tiếp tục →", 0, 494, 1184, 58, theme, null);
                s.texts = new[] { title, summary, details, points };
                s.buttons = new[] { next };
                s.scrolls = new[] { scroll };
                feedback = PrefabUtility.SaveAsPrefabAsset(root.gameObject, Folder + "MatchingFeedbackScreen.prefab");
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(root.gameObject);
            }
        }
        catalog.matching = screen.GetComponent<UiScreen>();
        catalog.matchingFeedback = feedback.GetComponent<UiScreen>();
        EditorUtility.SetDirty(catalog);
        AssetDatabase.SaveAssets();
        Debug.Log("MATCHING_PREFABS_READY existing authored assets preserved");
    }
}
