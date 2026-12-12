using UnityEngine;
using UnityEngine.EventSystems;

namespace GameGiaoDuc.Learning
{
    public sealed class UiPress : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        private float target = 1;

        public void OnPointerDown(PointerEventData e)
        {
            target = .97f;
        }

        public void OnPointerUp(PointerEventData e)
        {
            target = 1;
        }

        public void OnPointerExit(PointerEventData e)
        {
            target = 1;
        }

        private void Update()
        {
            transform.localScale = Vector3.Lerp(
                transform.localScale,
                Vector3.one * target,
                Time.unscaledDeltaTime * 24);
        }
    }
}
