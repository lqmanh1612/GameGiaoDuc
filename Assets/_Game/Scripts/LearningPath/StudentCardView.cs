using System;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class StudentCardView : MonoBehaviour
    {
        public TextMeshProUGUI title, details, badge;
        public Image artwork;
        public Button action;

        public void Bind(string heading, string body, string state, string label, Action click)
        {
            title.text = heading;
            details.text = body;
            badge.text = state;
            action.GetComponentInChildren<TextMeshProUGUI>(true).text = label;
            action.onClick.RemoveAllListeners();
            action.interactable = click != null;
            if (click != null)
                action.onClick.AddListener(() => click());
        }
    }
}
