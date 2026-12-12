using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // Authored child graphic. Border stays inside the control so scroll/map masks
    // cannot crop it; it never intercepts clicks or changes the layout.
    public sealed class InteractionFrame : MaskableGraphic
    {
        public bool ellipse;
        public float radius = 14, thickness = 3;
        public Color rim = new Color32(29, 57, 66, 255);

        protected override void OnPopulateMesh(VertexHelper mesh)
        {
            mesh.Clear();
            var r = rectTransform.rect;
            if (r.width < 6 || r.height < 6)
                return;
            Ring(mesh, r, 1, thickness + 1.5f, rim);
            Ring(mesh, r, 2, thickness, color);
        }

        void Ring(VertexHelper mesh, Rect rect, float inset, float width, Color tint)
        {
            int count = ellipse ? 40 : 32, offset = mesh.currentVertCount;
            for (int i = 0; i < count; i++)
            {
                mesh.AddVert(Point(rect, inset, i, count), tint, Vector2.zero);
                mesh.AddVert(Point(rect, inset + width, i, count), tint, Vector2.zero);
            }
            for (int i = 0; i < count; i++)
            {
                int a = offset + i * 2, b = offset + ((i + 1) % count) * 2;
                mesh.AddTriangle(a, b, b + 1);
                mesh.AddTriangle(a, b + 1, a + 1);
            }
        }

        Vector3 Point(Rect rect, float inset, int index, int count)
        {
            float x0 = rect.xMin + inset, x1 = rect.xMax - inset, y0 = rect.yMin + inset, y1 = rect.yMax - inset;
            if (ellipse)
            {
                float a = index * 2 * Mathf.PI / count;
                return new Vector3(
                    (x0 + x1) / 2 + Mathf.Cos(a) * (x1 - x0) / 2,
                    (y0 + y1) / 2 + Mathf.Sin(a) * (y1 - y0) / 2);
            }
            int corner = index / 8, step = index % 8;
            float rad = Mathf.Clamp(radius - inset, 0, Mathf.Min(x1 - x0, y1 - y0) / 2),
                angle = (corner * 90 + step * 90f / 7) * Mathf.Deg2Rad;
            float cx = corner == 0 || corner == 3 ? x1 - rad : x0 + rad, cy = corner < 2 ? y1 - rad : y0 + rad;
            return new Vector3(cx + Mathf.Cos(angle) * rad, cy + Mathf.Sin(angle) * rad);
        }
    }
}
