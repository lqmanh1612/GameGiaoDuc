using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class MatchingLines : MaskableGraphic
    {
        public readonly List<RectTransform> left = new List<RectTransform>(), right = new List<RectTransform>();
        public float thickness = 3;
        private readonly Vector3[] corners = new Vector3[4];
        private readonly UIVertex[] quad = new UIVertex[4];

        protected override void OnPopulateMesh(VertexHelper mesh)
        {
            mesh.Clear();
            for (int i = 0; i < left.Count && i < right.Count; i++)
            {
                if (!left[i] || !right[i])
                    continue;
                left[i].GetWorldCorners(corners);
                var a = (Vector2)transform.InverseTransformPoint((corners[2] + corners[3]) / 2);
                right[i].GetWorldCorners(corners);
                var b = (Vector2)transform.InverseTransformPoint((corners[0] + corners[1]) / 2);
                var d = b - a;
                var n = new Vector2(-d.y, d.x).normalized * thickness / 2;
                for (int k = 0; k < 4; k++)
                {
                    quad[k] = UIVertex.simpleVert;
                    quad[k].color = color;
                }
                quad[0].position = a + n;
                quad[1].position = b + n;
                quad[2].position = b - n;
                quad[3].position = a - n;
                mesh.AddUIVertexQuad(quad);
            }
        }

        private void LateUpdate()
        {
            if (left.Count > 0)
                SetVerticesDirty();
        }
    }
}
