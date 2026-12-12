using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // The layout is authored in a prefab and in LearningPath, including owl/effects.
    public sealed class LessonMilestoneScreen : MonoBehaviour
    {
        public TextMeshProUGUI heading, subtitle, count;
        public Image progress;
        public OwlCompanion companion;
        public GameObject streakBadge, halfwayDots;
        public Image[] dots;
        public Color filled = new Color32(0, 145, 132, 255), empty = new Color32(223, 234, 231, 255);

        public void Bind(LessonMilestone milestone, int completed, int total, bool matching)
        {
            bool streak = (milestone & LessonMilestone.ThreeCorrect) != 0;
            bool half = (milestone & LessonMilestone.Halfway) != 0;
            heading.text = streak
                ? (matching ? "3 bảng ghép đúng liên tiếp!" : "3 câu đúng liên tiếp!")
                : "Đã đi được nửa bài học!";
            subtitle.text = streak && half
                ? "Bạn đã đi được nửa bài học. Tiếp tục cố gắng nào!"
                : streak ? "Bạn đang làm rất tốt!" : "Tiếp tục cố gắng nào!";
            count.text = completed + " / " + total + (matching ? " bảng" : " câu");
            float fraction = Mathf.Clamp01((float)completed / Mathf.Max(1, total));
            progress.fillAmount = fraction;
            streakBadge.SetActive(streak);
            halfwayDots.SetActive(half);
            for (int i = 0; i < dots.Length; i++)
                dots[i].color = (i + 1f) / dots.Length <= fraction + .001f ? filled : empty;
            companion.Show(streak ? OwlCompanion.Mood.Correct : OwlCompanion.Mood.Encourage);
        }
    }
}
