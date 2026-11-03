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
        public Image progress,timerFill;
        public Image[] stars;
        public void Text(int index,string value){texts[index].text=value;}
        public void Click(int index,Action action){buttons[index].onClick.RemoveAllListeners();if(action!=null)buttons[index].onClick.AddListener(()=>action());}
    }
}
