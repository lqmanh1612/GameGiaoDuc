using System;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class JoyfulPathScreen : MonoBehaviour
    {
        public Button classrooms, settings;
        public RectTransform connectorPrefab;
        public Vector2[] nodeOffsets;
        public float groupHeight = 330, afterHeader = 22;

        public void Bind(Action openClassrooms, Action openSettings)
        {
            BindButton(classrooms, openClassrooms);
            BindButton(settings, openSettings);
        }

        static void BindButton(Button button, Action action)
        {
            button.onClick.RemoveAllListeners();
            button.interactable = action != null;
            if (action != null)
                button.onClick.AddListener(() => action());
        }

        public Vector2 Position(int index, float top)
        {
            int count = nodeOffsets.Length;
            // Reverse every other row so paths remain continuous for long units.
            int row = index / count, slot = index % count;
            var point = nodeOffsets[row % 2 == 0 ? slot : count - 1 - slot];
            return point + new Vector2(0, top + row * groupHeight);
        }

        public void Connect(UiScreen owner, Vector2 a, Vector2 b)
        {
            var line = Instantiate(connectorPrefab, owner.content);
            owner.Track(line.gameObject);
            var direction = (b - a).normalized;
            a += direction * 53;
            b -= direction * 53;
            line.anchoredPosition = new Vector2(a.x, -a.y);
            line.sizeDelta = new Vector2(Vector2.Distance(a, b), line.sizeDelta.y);
            line.localRotation = Quaternion.Euler(0, 0, -Mathf.Atan2(direction.y, direction.x) * Mathf.Rad2Deg);
            line.SetAsFirstSibling();
        }
    }
}
