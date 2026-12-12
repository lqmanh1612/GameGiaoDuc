using System;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class LoginPortalLinks : MonoBehaviour
    {
        public Button teacher, admin, settings;
        public TMP_InputField endpoint;
        public TextMeshProUGUI accountHelp;
        private Action<string> open;

        public static string PortalUrl(string apiRoot, string portal)
        {
            if (portal != "teacher" && portal != "admin" && portal != "register-student")
                throw new ArgumentException("Unknown portal");
            if (!Uri.TryCreate(apiRoot, UriKind.Absolute, out var uri)
                || (uri.Scheme != "http" && uri.Scheme != "https"))
                throw new ArgumentException("Invalid server URL");
            return uri.GetLeftPart(UriPartial.Authority)
                + (portal == "register-student" ? "/cms/?register=student#cms-register" : "/cms/?portal=" + portal);
        }

        public void Initialize(string apiRoot, Action<string> navigate = null)
        {
            open = navigate ?? Application.OpenURL;
            endpoint.text = apiRoot;
            endpoint.gameObject.SetActive(false);
            accountHelp.gameObject.SetActive(true);
            teacher.onClick.RemoveAllListeners();
            teacher.onClick.AddListener(() => Go("teacher"));
            admin.onClick.RemoveAllListeners();
            admin.onClick.AddListener(() => Go("admin"));
            settings.gameObject.SetActive(Application.platform != RuntimePlatform.WebGLPlayer);
            settings.onClick.RemoveAllListeners();
            settings.onClick.AddListener(() =>
            {
                bool show = !endpoint.gameObject.activeSelf;
                endpoint.gameObject.SetActive(show);
                accountHelp.gameObject.SetActive(!show);
            });
        }

        private void Go(string portal)
        {
            try
            {
                open(PortalUrl(endpoint.text, portal));
            }
            catch (ArgumentException)
            {
                endpoint.gameObject.SetActive(false);
                accountHelp.gameObject.SetActive(true);
                accountHelp.text = "Địa chỉ máy chủ chưa hợp lệ. Kiểm tra cấu hình kết nối trước khi vào CMS.";
            }
        }

        public void RegisterStudent()
        {
            Go("register-student");
        }
    }
}
