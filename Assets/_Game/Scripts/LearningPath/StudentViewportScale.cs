using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // Responsive density only. Authored positions/sizes remain in the prefabs.
    [RequireComponent(typeof(CanvasScaler)), DefaultExecutionOrder(-100)]
    public sealed class StudentViewportScale : MonoBehaviour
    {
        public float designWidth = 1280;
        public float maximumScale = 1;
        private CanvasScaler scaler;
        private int width;

        private void OnEnable()
        {
            scaler = GetComponent<CanvasScaler>();
            width = -1;
            Update();
        }

        private void Update()
        {
            if (width == Screen.width)
                return;
            width = Screen.width;
            scaler.scaleFactor = Mathf.Min(maximumScale, Mathf.Max(1, width) / Mathf.Max(1, designWidth));
        }
    }
}
