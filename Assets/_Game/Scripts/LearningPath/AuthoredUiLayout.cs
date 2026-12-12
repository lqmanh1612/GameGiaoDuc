using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;

namespace GameGiaoDuc.Learning
{
    // Compatibility binding for the existing arcade layouts. The stored IDs
    // describe original authoring slots, NOT current RectTransform positions.
    // Renaming, reparenting within a panel and moving a node in Inspector must
    // not require changing its ID. Never regenerate over artist-edited assets.
    public sealed class AuthoredUiLayout : MonoBehaviour
    {
        [Serializable]
        public sealed class Slot
        {
            public Transform parent;
            public string id;
            public RectTransform target;
        }

        [Serializable]
        public sealed class Screen
        {
            public string key;
            public RectTransform panel;
        }

        public RectTransform root;
        public List<Slot> slots = new List<Slot>();
        public List<Screen> screens = new List<Screen>();
        [NonSerialized] public bool authoring;
        private readonly Dictionary<string, int> counters = new Dictionary<string, int>();
        private Dictionary<string, RectTransform> cache;

        private string Key(Transform parent, string id) => parent.GetInstanceID() + ":" + id;

        public void BeginPass()
        {
            counters.Clear();
        }

        public RectTransform Resolve(Transform parent, float x, float y, Func<RectTransform> create)
        {
            string prefix = x.ToString("R", CultureInfo.InvariantCulture)
                + ","
                + y.ToString("R", CultureInfo.InvariantCulture);
            string countKey = Key(parent, prefix);
            counters.TryGetValue(countKey, out int index);
            counters[countKey] = index + 1;
            string id = prefix + ":" + index;
            if (authoring)
            {
                var saved = slots.Find(s => s.parent == parent && s.id == id);
                if (saved != null)
                {
                    saved.target.gameObject.SetActive(true);
                    return saved.target;
                }
                var made = create();
                slots.Add(new Slot { parent = parent, id = id, target = made });
                cache = null;
                return made;
            }
            if (cache == null)
            {
                cache = new Dictionary<string, RectTransform>();
                foreach (var slot in slots)
                    if (slot.parent && slot.target)
                        cache.Add(Key(slot.parent, slot.id), slot.target);
            }
            if (!cache.TryGetValue(Key(parent, id), out var rect) || !rect)
                throw new InvalidOperationException(
                    "Missing authored UI slot "
                        + parent.name
                        + "/"
                        + id
                        + ". Repair bindings in Editor; do not rebuild UI at runtime.");
            rect.gameObject.SetActive(true);
            return rect;
        }

        public RectTransform Show(string key)
        {
            foreach (var screen in screens)
                screen.panel.gameObject.SetActive(false);
            var match = screens.Find(s => s.key == key);
            if (match == null)
                throw new InvalidOperationException("Missing authored screen: " + key);
            var panel = match.panel;
            panel.gameObject.SetActive(true);
            // Only the bound data-driven controls are reset. Extra static
            // decorations/text authored by a designer remain visible.
            foreach (var slot in slots)
                if (slot.parent == panel && slot.target)
                    slot.target.gameObject.SetActive(false);
            BeginPass();
            return panel;
        }
    }
}
