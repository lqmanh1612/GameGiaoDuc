using TMPro;
using UnityEngine;

namespace GameGiaoDuc.Learning
{
    [CreateAssetMenu(menuName = "GameGiaoDuc/Learning Theme")]
    public sealed class LearningTheme : ScriptableObject
    {
        public TMP_FontAsset font;
        public Sprite rounded, circle, star;
        public Color background = new Color32(241, 245, 251, 255);
        public Color primary = new Color32(38, 156, 104, 255);
        public Color gold = new Color32(214, 163, 67, 255);
        public Color ink = new Color32(36, 55, 68, 255);
        public Color muted = new Color32(96, 112, 128, 255);
        public Color disabled = new Color32(151, 157, 166, 255);
        public Color error = new Color32(217, 93, 99, 255);
    }
}
