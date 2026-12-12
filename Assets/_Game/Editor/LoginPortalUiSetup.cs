using System;
using System.Linq;
using UnityEditor;
using UnityEngine;
using TMPro;
using GameGiaoDuc.Learning;

public static class LoginPortalUiSetup
{
    [MenuItem("GameGiaoDuc/UI/Clarify Role Entry")]
    public static void Apply()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play Mode before editing prefab.");
        const string path = "Assets/_Game/Prefabs/UI/Screens/AuthScreen.prefab";
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(path);
        var theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        if (prefab.GetComponent<LoginPortalLinks>())
        {
            var existing = UnityEngine.Object.Instantiate(prefab);
            try
            {
                var link = existing.GetComponent<LoginPortalLinks>();
                var hint = existing.GetComponentsInChildren<TextMeshProUGUI>(true).FirstOrDefault(t => t.text == "Tùy chọn cho bản Windows."
                    && t.transform.parent == existing.transform);
                if (hint)
                {
                    hint.rectTransform.SetParent(link.settings.transform, false);
                    hint.rectTransform.anchorMin = hint.rectTransform.anchorMax = hint.rectTransform.pivot = new Vector2(
                        0,
                        1);
                    hint.rectTransform.anchoredPosition = new Vector2(0, -58);
                    PrefabUtility.SaveAsPrefabAsset(existing, path);
                    AssetDatabase.SaveAssets();
                }
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(existing);
            }
            Debug.Log("ROLE_ENTRY_PREFAB_ALREADY_PRESENT");
            return;
        }
        var root = UnityEngine.Object.Instantiate(prefab);
        root.name = "AuthScreen";
        try
        {
            var s = root.GetComponent<UiScreen>();
            var card = root.transform.Find("LoginCard");
            foreach (var text in root.GetComponentsInChildren<TextMeshProUGUI>(true))
            {
                if (text.text == "Chào mừng bạn trở lại")
                    text.text = "Đăng nhập học sinh";
                if (text.text == "Đăng nhập để lưu hành trình học tập.")
                    text.text = "Dùng tài khoản học sinh do Admin cấp.";
                if (text.text == "Tài khoản được cấp cho bản học thử.")
                {
                    text.text = "Giáo viên và Admin chọn khu vực bên trái.";
                    text.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, 42);
                }
            }
            s.inputs[0].text = "";
            s.inputs[2].gameObject.SetActive(false);
            var links = root.AddComponent<LoginPortalLinks>();
            links.endpoint = s.inputs[2];
            UiKit.Text(root.transform, "Bạn là ai?", 0, 0, 264, 48, theme, 30, null, true);
            var student = UiKit.Panel(
                "StudentArea",
                root.transform,
                0,
                62,
                264,
                128,
                new Color(.88f, .96f, .91f),
                theme.rounded);
            UiKit.Text(student.transform, "HỌC SINH", 16, 12, 232, 34, theme, 24, theme.primary, true);
            UiKit.Text(student.transform, "Chơi bài học, nhận sao và xem lịch sử cá nhân.", 16, 52, 232, 66, theme, 20);
            UiKit.Text(root.transform, "GIÁO VIÊN", 0, 212, 264, 32, theme, 24, null, true);
            UiKit.Text(
                root.transform,
                "Soạn bài, xuất bản nội dung và xem báo cáo học tập.",
                0,
                250,
                264,
                70,
                theme,
                20,
                theme.muted);
            links.teacher = UiKit.Button(root.transform, "Vào CMS giáo viên", 0, 326, 264, 50, theme, null);
            UiKit.Text(root.transform, "QUẢN TRỊ VIÊN", 0, 402, 264, 32, theme, 23, null, true);
            UiKit.Text(
                root.transform,
                "Cấp tài khoản, phân quyền và quản trị nội dung.",
                0,
                440,
                264,
                66,
                theme,
                20,
                theme.muted);
            links.admin = UiKit.Button(root.transform, "Vào CMS Admin", 0, 510, 264, 50, theme, null);
            UiKit.Text(root.transform, "Chưa có tài khoản?", 920, 0, 264, 64, theme, 26, null, true);
            UiKit.Text(
                root.transform,
                "Liên hệ Admin của đơn vị để được cấp tài khoản học sinh hoặc giáo viên.\n\nGiáo viên quản lý nội dung trong CMS; học sinh học và xem lịch sử trong game.",
                920,
                80,
                264,
                268,
                theme,
                21,
                theme.muted);
            links.settings = UiKit.Button(
                root.transform,
                "Cấu hình kết nối",
                920,
                462,
                264,
                50,
                theme,
                null,
                theme.muted);
            UiKit.Text(links.settings.transform, "Tùy chọn cho bản Windows.", 0, 58, 264, 40, theme, 18, theme.muted);
            links.accountHelp = UiKit.Text(
                card,
                "Chưa có tài khoản? Liên hệ Admin để được cấp. Không cần tạo tài khoản trong game.",
                32,
                342,
                536,
                64,
                theme,
                20,
                theme.muted);
            PrefabUtility.SaveAsPrefabAsset(root, path);
            AssetDatabase.SaveAssets();
            Debug.Log("ROLE_ENTRY_PREFAB_READY");
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(root);
        }
    }
}
