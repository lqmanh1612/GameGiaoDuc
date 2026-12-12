using UnityEngine;

namespace GameGiaoDuc.Learning
{
    public sealed class UiPulse : MonoBehaviour
    {
        private void Update()
        {
            transform.localScale = Vector3.one * (PlayerPrefs.GetInt("reducedMotion", 0) == 1
                ? 1
                : 1.02f + .025f * Mathf.Sin(Time.unscaledTime * 2));
        }
    }
}
