using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // API state only; all geometry and decorations are authored in the prefab.
    public sealed class JoyfulLevelNode : MonoBehaviour
    {
        public Image pedestal, check;
        public Color readyColor = new Color32(0, 159, 142, 255),
            completeColor = new Color32(249, 190, 41, 255),
            lockedColor = new Color32(185, 198, 203, 255);
        public GameObject readyHint;
        public Image[] stars;

        public void Bind(PathLevelDto level, LearningTheme theme)
        {
            var color = !level.available || !level.isUnlocked
                ? lockedColor
                : level.completed ? completeColor : readyColor;
            GetComponent<UiScreen>().buttons[0].image.color = color;
            pedestal.color = new Color(color.r * .75f, color.g * .75f, color.b * .75f, 1);
            check.gameObject.SetActive(level.completed && level.isUnlocked);
            GetComponent<UiScreen>().buttons[0].GetComponentInChildren<TextMeshProUGUI>(true).gameObject.SetActive(!level.completed);
            readyHint.SetActive(level.available && level.isUnlocked && !level.completed);
            for (int i = 0; i < stars.Length; i++)
            {
                stars[i].gameObject.SetActive(level.completed);
                stars[i].color = i < level.bestStars ? completeColor : lockedColor;
            }
        }
    }
}
