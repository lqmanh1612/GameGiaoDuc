using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using TMPro;

namespace GameGiaoDuc.Learning
{
    [DisallowMultipleComponent]
    public sealed class InteractionHighlight : MonoBehaviour, IPointerEnterHandler, IPointerExitHandler, IPointerMoveHandler, IPointerDownHandler, ISelectHandler, IDeselectHandler
    {
        public Selectable control;
        public InteractionFrame frame;
        bool hover, focus;

        public bool Visible => frame && frame.enabled;

        public void OnPointerEnter(PointerEventData e)
        {
            Hover(e);
        }

        public void OnPointerMove(PointerEventData e)
        {
            Hover(e);
        }

        void Hover(PointerEventData e)
        {
            hover = !e.pointerEnter || e.pointerEnter.GetComponentInParent<Selectable>() == control;
            Refresh();
        }

        public void OnPointerExit(PointerEventData e)
        {
            hover = false;
            Refresh();
        }

        public void OnPointerDown(PointerEventData e)
        {
            if (!(control is TMP_InputField))
                focus = false;
            Refresh();
        }

        public void OnSelect(BaseEventData e)
        {
            focus = !(e is PointerEventData) || control is TMP_InputField;
            Refresh();
        }

        public void OnDeselect(BaseEventData e)
        {
            focus = false;
            Refresh();
        }

        void OnEnable()
        {
            hover = focus = false;
            Refresh();
        }

        void OnDisable()
        {
            hover = focus = false;
            if (frame)
                frame.enabled = false;
        }

        // Also handles affordability/lock/CanvasGroup changes while pointer is still.
        void LateUpdate()
        {
            Refresh();
        }

        void Refresh()
        {
            bool visible = control && control.isActiveAndEnabled && control.IsInteractable() && (hover || focus);
            if (frame && frame.enabled != visible)
                frame.enabled = visible;
        }
    }
}
