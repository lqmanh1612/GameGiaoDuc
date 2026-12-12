using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.KnowledgeDefense
{
    // Authored UI graphic pool: vertices animate; GameObjects are never created in Play.
    [RequireComponent(typeof(CanvasRenderer))]
    public sealed class DefenseVfxGraphic : MaskableGraphic
    {
        [Range(0, 5)] public int family;
        public Vector2 from = new(40, 80), to = new(200, 80);
        public float radius = 45, duration = .42f;
        public bool area, preview, status, burning, frozen;
        [Range(0, 1)] public float previewProgress = .6f;
        float age, intensity = 1;

        protected override void OnEnable()
        {
            base.OnEnable();
            if (Application.isPlaying && preview)
                gameObject.SetActive(false);
        }

        public bool Alive => preview || age < duration;

        public void Begin(DefenseRun.Hit hit)
        {
            family = hit.Type;
            from = hit.From;
            to = hit.To;
            radius = hit.Radius;
            area = hit.Area;
            intensity = hit.Intensity > 0 ? hit.Intensity : 1;
            duration = family == 3 ? .23f : area ? .58f : .44f;
            age = 0;
            preview = false;
            status = false;
            gameObject.SetActive(true);
            SetVerticesDirty();
        }

        public void Advance(float dt)
        {
            if (preview || status)
                return;
            age += dt;
            if (age >= duration)
                gameObject.SetActive(false);
            else
                SetVerticesDirty();
        }

        public void Status(bool burn, bool ice)
        {
            status = true;
            burning = burn;
            frozen = ice;
            gameObject.SetActive(burn || ice);
            SetVerticesDirty();
        }

        protected override void OnPopulateMesh(VertexHelper v)
        {
            v.Clear();
            float t = preview ? previewProgress : Mathf.Clamp01(age / duration);
            Color c = family switch
            {
                0 => new Color(1, .84f, .25f),
                1 => new Color(.3f, .85f, 1),
                2 => new Color(1, .54f, .12f),
                3 => new Color(.8f, .5f, 1),
                4 => new Color(.3f, 1, .65f),
                _ => new Color(1, .38f, .08f)
            };
            if (status)
            {
                if (frozen)
                    Ring(v, new Vector2(13, 13), 17, 2, new Color(.35f, .9f, 1, .8f));
                if (burning)
                    Flame(v, new Vector2(13, -12), 9, new Color(1, .45f, .08f));
                return;
            }
            if (area)
            {
                float p = Mathf.Clamp01((t - .32f) / .68f);
                if (t < .32f)
                    return;
                Ring(v, to, radius * (.25f + .75f * p), 3, Alpha(c, (1 - p) * .65f));
                Disc(v, to, radius * .7f * p, Alpha(c, (1 - p) * .13f));
                return;
            }
            if (family == 3)
            {
                float fade = (1 - t) * intensity;
                Vector2 delta = to - from, normal = new Vector2(-delta.y, delta.x).normalized;
                Vector2 last = from;
                for (int i = 1; i <= 7; i++)
                {
                    Vector2 next = Vector2.Lerp(from, to, i / 7f)
                        + (i == 7 ? Vector2.zero : normal * ((i % 2 == 0 ? -1 : 1) * 8));
                    Line(v, last, next, 5 * Mathf.Sqrt(intensity), Alpha(c, fade * .7f));
                    Line(v, last, next, 2, Alpha(Color.white, fade));
                    last = next;
                }
                Star(v, to, 12, Alpha(c, fade));
                return;
            }
            if (t < .18f)
                Star(v, from, 8, Alpha(c, 1 - t / .18f));
            float flight = Mathf.Min(1, t / .62f);
            Vector2 position = Vector2.Lerp(from, to, flight);
            if (family == 2)
                position.y -= Mathf.Sin(flight * Mathf.PI) * 65;
            if (t < .65f)
            {
                Vector2 direction = (to - from).normalized;
                Line(v, position - direction * 35, position, 6, Alpha(c, .2f));
                Line(v, position - direction * 22, position, 2, c);
                if (family == 0)
                {
                    Line(v, position - direction * 23, position, 3, c);
                    Vector2 n = new(-direction.y, direction.x);
                    Triangle(
                        v,
                        position + direction * 7,
                        position - direction * 4 + n * 5,
                        position - direction * 4 - n * 5,
                        Color.white);
                }
                else if (family == 1)
                {
                    Diamond(v, position, 11, 6, c);
                    Diamond(v, position, 6, 3, Color.white);
                }
                else if (family == 2)
                {
                    Disc(v, position, 9, new Color(.15f, .18f, .23f));
                    Line(v, position + new Vector2(3, -7), position + new Vector2(7, -13), 2, c);
                    Star(v, position + new Vector2(7, -14), 5, c);
                }
                else if (family == 5)
                    Flame(v, position, 12, c);
                else
                {
                    Disc(v, position, 7, Alpha(c, .3f));
                    Disc(v, position, 3, Color.white);
                }
            }
            else
            {
                float fade = (1 - t) / .35f;
                Star(v, to, 19 * (1.2f - fade * .3f), Alpha(c, fade));
                Ring(v, to, 9 + 17 * (1 - fade), 2, Alpha(c, fade * .6f));
            }
        }

        static Color Alpha(Color c, float a)
        {
            c.a = a;
            return c;
        }

        void Triangle(VertexHelper v, Vector2 a, Vector2 b, Vector2 c, Color color)
        {
            color *= this.color;
            int n = v.currentVertCount;
            v.AddVert(new Vector3(a.x, -a.y), color, Vector2.zero);
            v.AddVert(new Vector3(b.x, -b.y), color, Vector2.zero);
            v.AddVert(new Vector3(c.x, -c.y), color, Vector2.zero);
            v.AddTriangle(n, n + 1, n + 2);
        }

        void Line(VertexHelper v, Vector2 a, Vector2 b, float width, Color c)
        {
            Vector2 n = new Vector2(-(b - a).y, (b - a).x).normalized * width * .5f;
            Triangle(v, a + n, b + n, b - n, c);
            Triangle(v, a + n, b - n, a - n, c);
        }

        void Disc(VertexHelper v, Vector2 p, float r, Color c)
        {
            for (int i = 0; i < 20; i++)
                Triangle(v, p, p + Dir(i * 2 * Mathf.PI / 20) * r, p + Dir((i + 1) * 2 * Mathf.PI / 20) * r, c);
        }

        static Vector2 Dir(float a) => new(Mathf.Cos(a), Mathf.Sin(a));

        void Ring(VertexHelper v, Vector2 p, float r, float width, Color c)
        {
            for (int i = 0; i < 24; i++)
            {
                Vector2 a = p + Dir(i * 2 * Mathf.PI / 24) * r, b = p + Dir((i + 1) * 2 * Mathf.PI / 24) * r;
                Line(v, a, b, width, c);
            }
        }

        void Diamond(VertexHelper v, Vector2 p, float x, float y, Color c)
        {
            Triangle(v, p + new Vector2(-x, 0), p + new Vector2(0, -y), p + new Vector2(x, 0), c);
            Triangle(v, p + new Vector2(-x, 0), p + new Vector2(x, 0), p + new Vector2(0, y), c);
        }

        void Star(VertexHelper v, Vector2 p, float r, Color c)
        {
            for (int i = 0; i < 8; i++)
            {
                float a = i * Mathf.PI / 4, b = (i + 1) * Mathf.PI / 4;
                Triangle(v, p, p + Dir(a) * (i % 2 == 0 ? r : r * .35f), p + Dir(b) * (i % 2 == 0 ? r * .35f : r), c);
            }
        }

        void Flame(VertexHelper v, Vector2 p, float r, Color c)
        {
            Disc(v, p, r * .65f, c);
            Triangle(
                v,
                p + new Vector2(-r * .6f, 0),
                p + new Vector2(r * .6f, 0),
                p + new Vector2(-r * .2f, -r * 1.6f),
                c);
            Disc(v, p, r * .3f, new Color(1, .9f, .3f));
        }
    }
}
