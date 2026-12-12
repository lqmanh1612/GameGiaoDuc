using System;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class UiScreen : MonoBehaviour
    {
        // Serialized references survive hierarchy reordering and renaming.
        public TextMeshProUGUI[] texts;
        public Button[] buttons;
        public TMP_InputField[] inputs;
        public ScrollRect[] scrolls;
        public Image[] images;
        public RectTransform content;
        public GameObject emptyState;
        public Image progress, timerFill;
        public Image[] stars;
        private readonly System.Collections.Generic.List<GameObject> runtimeItems = new System.Collections.Generic.List<GameObject>();

        public void Track(GameObject item)
        {
            runtimeItems.Add(item);
        }

        public void ClearRuntime()
        {
            foreach (var item in runtimeItems)
                if (item)
                {
                    item.SetActive(false);
                    Destroy(item);
                }
            runtimeItems.Clear();
            if (scrolls != null)
                foreach (var scroll in scrolls)
                    if (scroll)
                        scroll.verticalNormalizedPosition = 1;
        }

        public void Text(int index, string value)
        {
            texts[index].text = value;
        }

        public void Click(int index, Action action)
        {
            buttons[index].onClick.RemoveAllListeners();
            if (action != null)
                buttons[index].onClick.AddListener(() => action());
        }
    }
}
