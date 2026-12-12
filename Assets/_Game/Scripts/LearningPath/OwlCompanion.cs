using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // Presentation only: the controller chooses a mood after receiving server data.
    [DisallowMultipleComponent]
    public sealed class OwlCompanion : MonoBehaviour
    {
        public enum Mood
        {
            Question, Correct, Encourage
        }

        public Image artwork;
        public Sprite question, correct, encourage;
        public RectTransform motionRoot;
        public RectTransform[] celebrationStars = new RectTransform[0];
        public Mood previewMood;
        public float idleBob = 2f, celebrationJump = 16f;
        public Mood CurrentMood { get; private set; }

        public bool MotionSuppressed => PlayerPrefs.GetInt("reducedMotion", 0) != 0;

        private Vector2 restingPosition;
        private Vector3 restingScale;
        private Quaternion restingRotation;
        private Vector2[] starPositions;
        private float elapsed;
        private bool initialized;

        private void OnValidate()
        {
            if (!Application.isPlaying && artwork)
                artwork.sprite = SpriteFor(previewMood);
        }

        private void OnEnable()
        {
            if (!motionRoot)
                return;
            restingPosition = motionRoot.anchoredPosition;
            restingScale = motionRoot.localScale;
            restingRotation = motionRoot.localRotation;
            starPositions = new Vector2[celebrationStars.Length];
            for (int i = 0; i < celebrationStars.Length; i++)
                starPositions[i] = celebrationStars[i].anchoredPosition;
            initialized = true;
            Show(previewMood);
        }

        private Sprite SpriteFor(Mood mood) => mood == Mood.Correct
            ? correct
            : mood == Mood.Encourage ? encourage : question;

        public void Show(Mood mood)
        {
            CurrentMood = mood;
            elapsed = 0;
            if (artwork)
                artwork.sprite = SpriteFor(mood);
            if (initialized)
                ResetPose();
        }

        private void ResetPose()
        {
            if (!motionRoot)
                return;
            motionRoot.anchoredPosition = restingPosition;
            motionRoot.localScale = restingScale;
            motionRoot.localRotation = restingRotation;
            for (int i = 0; i < celebrationStars.Length; i++)
            {
                celebrationStars[i].anchoredPosition = starPositions[i];
                celebrationStars[i].gameObject.SetActive(false);
            }
        }

        private void OnDisable()
        {
            if (initialized)
                ResetPose();
            initialized = false;
        }

        private void Update()
        {
            if (!initialized)
                return;
            elapsed += Time.unscaledDeltaTime;
            if (MotionSuppressed)
            {
                ResetPose();
                return;
            }
            float hop = CurrentMood == Mood.Correct && elapsed < .7f ? Mathf.Sin(elapsed / .7f * Mathf.PI) : 0;
            float tilt = CurrentMood == Mood.Encourage && elapsed < .7f ? Mathf.Sin(elapsed / .7f * Mathf.PI) * 4 : 0;
            motionRoot.anchoredPosition = restingPosition
                + Vector2.up * (Mathf.Sin(elapsed * 2.4f) * idleBob + hop * celebrationJump);
            motionRoot.localScale = restingScale * (1 + hop * .035f);
            motionRoot.localRotation = restingRotation * Quaternion.Euler(0, 0, tilt);
            for (int i = 0; i < celebrationStars.Length; i++)
            {
                bool visible = CurrentMood == Mood.Correct && elapsed < 1.1f;
                var star = celebrationStars[i];
                star.gameObject.SetActive(visible);
                if (!visible)
                    continue;
                float angle = i * Mathf.PI * 2 / celebrationStars.Length;
                star.anchoredPosition = starPositions[i]
                    + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle)) * elapsed * 22;
                star.localRotation = Quaternion.Euler(0, 0, elapsed * 40 + i * 19);
                var color = star.GetComponent<Image>().color;
                color.a = Mathf.Clamp01(1 - elapsed / 1.1f);
                star.GetComponent<Image>().color = color;
            }
        }
    }
}
