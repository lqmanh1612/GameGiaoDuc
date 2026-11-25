using GameGiaoDuc.Slice;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // Serialized visual bindings, shared by authored quiz/feedback/result screens.
    public sealed class LessonVisuals : MonoBehaviour
    {
        public OwlCompanion companion;
        public Image lessonProgress, feedbackSurface;
        public TextMeshProUGUI pointsValue, speedValue, comboValue, accuracyValue, starsValue, subtitle;
        public ScrollRect explanationScroll;
        public TextMeshProUGUI explanation, answerHeading;
        public Color positive = new Color32(231,249,241,255), retry = new Color32(255,242,227,255);

        public void Question(PathQuestionDto item)
        {
            companion.Show(OwlCompanion.Mood.Question);
            if (lessonProgress) lessonProgress.fillAmount = Mathf.Clamp01((item.sequence - 1f) / Mathf.Max(1, item.totalItems));
        }
        public void Feedback(PathFeedbackDto feedback)
        {
            companion.Show(feedback.correct ? OwlCompanion.Mood.Correct : OwlCompanion.Mood.Encourage);
            if (feedbackSurface) feedbackSurface.color = feedback.correct ? positive : retry;
            if (pointsValue) pointsValue.text = "+" + feedback.awardedScore;
            if (speedValue) speedValue.text = "+" + feedback.speedBonus;
            if (comboValue) comboValue.text = "+" + feedback.comboBonus;
            if (subtitle) subtitle.text = feedback.correct ? "Giỏi lắm, mình tiếp tục nhé!" : "Mỗi lần thử, mình lại hiểu thêm một chút.";
            if (explanationScroll && explanation)
            {
                float top = 0;
                if (answerHeading)
                {
                    float headingHeight = Mathf.Max(42, answerHeading.GetPreferredValues(answerHeading.text, answerHeading.rectTransform.rect.width, 0).y);
                    answerHeading.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, headingHeight);
                    top = headingHeight + 12;
                }
                explanation.rectTransform.anchoredPosition = new Vector2(explanation.rectTransform.anchoredPosition.x, -top);
                float h = explanation.GetPreferredValues(explanation.text, explanation.rectTransform.rect.width, 0).y;
                explanation.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, h);
                explanationScroll.content.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, Mathf.Max(explanationScroll.viewport.rect.height, top + h));
            }
        }
        public void Result(ResultDto result)
        {
            companion.Show(result.stars > 0 ? OwlCompanion.Mood.Correct : OwlCompanion.Mood.Encourage);
            if (pointsValue) pointsValue.text = result.score.ToString();
            if (accuracyValue) accuracyValue.text = result.accuracy.ToString("0.#") + "%";
            if (starsValue) starsValue.text = result.stars + "/3";
            if (subtitle) subtitle.text = result.stars == 3 ? "Bạn đã làm rất tốt!" : result.stars > 0 ? "Một bước tiến mới trên hành trình." : "Mình cùng thử lại và tiến bộ nhé!";
        }
    }
}
