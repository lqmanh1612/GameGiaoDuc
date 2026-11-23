using System;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // Presentation links only; authentication remains with the existing controller.
    public sealed class StudentLoginExtras : MonoBehaviour
    {
        public Button back, teacherTab, passwordToggle, recovery;
        public TMP_InputField password;
        public LoginPortalLinks portals;

        public void Initialize(string endpoint, Action<string> navigate = null)
        {
            Action<string> open = navigate ?? Application.OpenURL;
            // Editing a server URL must not crash the form before validation/retry.
            void Go(string route)
            {
                string currentEndpoint = portals.endpoint ? portals.endpoint.text : endpoint;
                if (Uri.TryCreate(currentEndpoint, UriKind.Absolute, out var uri) &&
                    (uri.Scheme == "http" || uri.Scheme == "https"))
                    open(uri.GetLeftPart(UriPartial.Authority) + route);
                else
                {
                    portals.accountHelp.gameObject.SetActive(true);
                    portals.accountHelp.text = "URL chưa hợp lệ.";
                }
            }
            Bind(back, () => Go("/cms/#home"));
            Bind(recovery, () => Go("/cms/#forgot"));
            Bind(teacherTab, () => portals.teacher.onClick.Invoke());
            SetVisible(false);
            Bind(passwordToggle, () => SetVisible(password.contentType == TMP_InputField.ContentType.Password));
        }

        private void SetVisible(bool visible)
        {
            password.contentType = visible ? TMP_InputField.ContentType.Standard : TMP_InputField.ContentType.Password;
            password.ForceLabelUpdate();
            passwordToggle.GetComponentInChildren<TextMeshProUGUI>().text = visible ? "Ẩn" : "Hiện";
        }

        private static void Bind(Button button, Action action)
        {
            button.onClick.RemoveAllListeners();
            button.onClick.AddListener(() => action());
        }
    }
}
