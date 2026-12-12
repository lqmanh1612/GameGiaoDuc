using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Practice
{
    public sealed class StudentArcadeHost : MonoBehaviour
    {
        public Button exit;

        private void OnEnable()
        {
            if (exit)
            {
                exit.onClick.RemoveAllListeners();
                exit.onClick.AddListener(PracticeRunClient.ReturnNative);
            }
        }
    }
}
