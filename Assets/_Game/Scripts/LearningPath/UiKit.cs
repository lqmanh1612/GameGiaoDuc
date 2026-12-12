using System;
using TMPro;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;

namespace GameGiaoDuc.Learning
{
    public static class UiKit
    {
        public static RectTransform Rect(string name, Transform parent, float x, float y, float w, float h)
        {
            var layout = parent ? parent.GetComponentInParent<AuthoredUiLayout>(true) : null;
            if (layout)
                return layout.Resolve(parent, x, y, () => CreateRect(name, parent, x, y, w, h));
            return CreateRect(name, parent, x, y, w, h);
        }

        private static RectTransform CreateRect(string name, Transform parent, float x, float y, float w, float h)
        {
            var r = new GameObject(name, typeof(RectTransform)).GetComponent<RectTransform>();
            r.SetParent(parent, false);
            r.anchorMin = r.anchorMax = new Vector2(0, 1);
            r.pivot = new Vector2(0, 1);
            r.anchoredPosition = new Vector2(x, -y);
            r.sizeDelta = new Vector2(w, h);
            return r;
        }

        public static Image Panel(
            string name,
            Transform parent,
            float x,
            float y,
            float w,
            float h,
            Color color,
            Sprite sprite = null)
        {
            var r = Rect(name, parent, x, y, w, h);
            var existing = r.GetComponent<Image>();
            if (existing)
                return existing;
            var i = r.gameObject.AddComponent<Image>();
            i.color = color;
            i.sprite = sprite;
            if (sprite != null)
                i.type = Image.Type.Sliced;
            return i;
        }

        public static TextMeshProUGUI Text(
            Transform parent,
            string value,
            float x,
            float y,
            float w,
            float h,
            LearningTheme theme,
            int size = 24,
            Color? color = null,
            bool bold = false)
        {
            var rect = Rect("Text", parent, x, y, w, h);
            var saved = rect.GetComponent<TextMeshProUGUI>();
            if (saved)
            {
                saved.text = value;
                return saved;
            }
            var text = rect.gameObject.AddComponent<TextMeshProUGUI>();
            text.font = theme.font;
            text.text = value;
            text.fontSize = size;
            text.enableAutoSizing = true;
            text.fontSizeMin = Mathf.Min(17, size);
            text.fontSizeMax = size;
            text.color = color ?? theme.ink;
            text.fontStyle = bold ? FontStyles.Bold : FontStyles.Normal;
            text.raycastTarget = false;
            text.textWrappingMode = TextWrappingModes.Normal;
            return text;
        }

        public static Button Button(
            Transform parent,
            string label,
            float x,
            float y,
            float w,
            float h,
            LearningTheme theme,
            Action click,
            Color? color = null)
        {
            var image = Panel(label, parent, x, y, w, h, color ?? theme.primary, theme.rounded);
            var authored = image.GetComponent<Button>();
            if (authored)
            {
                authored.enabled = true;
                authored.interactable = true;
                authored.GetComponentInChildren<TextMeshProUGUI>(true).text = label;
                authored.onClick.RemoveAllListeners();
                if (click != null)
                    authored.onClick.AddListener(() => click());
                image.color = color ?? theme.primary;
                return authored;
            }
            var button = image.gameObject.AddComponent<Button>();
            var colors = button.colors;
            colors.highlightedColor = new Color(.93f, 1f, .96f);
            colors.pressedColor = new Color(.75f, .87f, .8f);
            colors.disabledColor = new Color(.65f, .68f, .71f);
            button.colors = colors;
            var t = Text(image.transform, label, 16, 6, w - 32, h - 12, theme, 23, Color.white, true);
            t.alignment = TextAlignmentOptions.Center;
            if (click != null)
                button.onClick.AddListener(() => click());
            button.gameObject.AddComponent<UiPress>();
            return button;
        }

        public static TMP_InputField Input(
            Transform parent,
            string placeholder,
            float x,
            float y,
            float w,
            LearningTheme theme,
            bool secret = false)
        {
            var bg = Panel("Input", parent, x, y, w, 52, Color.white, theme.rounded);
            var input = bg.gameObject.AddComponent<TMP_InputField>();
            var viewport = Rect("Text Area", bg.transform, 14, 8, w - 28, 36);
            viewport.gameObject.AddComponent<RectMask2D>();
            var text = Text(viewport, "", 0, 0, w - 28, 36, theme, 22);
            var hint = Text(viewport, placeholder, 0, 0, w - 28, 36, theme, 22, theme.muted);
            input.textViewport = viewport;
            input.textComponent = text;
            input.placeholder = hint;
            input.characterLimit = secret ? 128 : 300;
            input.contentType = secret ? TMP_InputField.ContentType.Password : TMP_InputField.ContentType.Standard;
            return input;
        }

        public static ScrollRect Scroll(
            Transform parent,
            float x,
            float y,
            float w,
            float h,
            float contentHeight,
            out RectTransform content)
        {
            var r = Rect("Scroll", parent, x, y, w, h);
            var bg = r.gameObject.AddComponent<Image>();
            bg.color = new Color(1, 1, 1, .01f);
            var viewport = Rect("Viewport", r, 0, 0, w, h);
            viewport.gameObject.AddComponent<RectMask2D>();
            content = Rect("Content", viewport, 0, 0, w, Mathf.Max(h, contentHeight));
            var scroll = r.gameObject.AddComponent<ScrollRect>();
            scroll.viewport = viewport;
            scroll.content = content;
            scroll.horizontal = false;
            scroll.movementType = ScrollRect.MovementType.Clamped;
            scroll.scrollSensitivity = 38;
            return scroll;
        }
    }
}
