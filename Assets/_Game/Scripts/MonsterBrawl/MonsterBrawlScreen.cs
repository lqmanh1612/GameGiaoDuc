using System;
using System.Collections;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Practice;
using TMPro;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UI;

namespace GameGiaoDuc.MonsterBrawl
{
    public sealed class MonsterBrawlScreen : MonoBehaviour
    {
        public LearningTheme theme;
        public TextAsset sample;
        public AuthoredUiLayout authored;

        private static readonly Color Ink = new Color32(36, 63, 73, 255);
        private static readonly Color Muted = new Color32(99, 121, 128, 255);
        private static readonly Color Violet = new Color32(8, 125, 122, 255);
        private static readonly Color Green = new Color32(22, 112, 80, 255);
        private static readonly Color Pale = new Color32(242, 246, 248, 255);
        private static readonly Color Arena = new Color32(24, 43, 53, 255);
        private static readonly Color Mint = new Color32(128, 241, 186, 255);
        private static readonly Color Amber = new Color32(249, 173, 104, 255);
        private static readonly Color EnemyColor = new Color32(183, 141, 247, 255);

        private BrawlContent content;
        private BrawlRun run;
        private RectTransform root, field, sidebar;
        private TextMeshProUGUI time, health, xp, footer;
        private Image attack, player, aura, healthFill, xpFill;
        private Image[] enemies, crystals;
        private float accumulator;
        private bool keyboardMoved, pointerMoved;

        private PracticeRunClient practice;
        private bool waiting;
        private int? retryOption;
        private TextMeshProUGUI practiceStatus;
        private TextMeshProUGUI subtitle;

        private bool initialized;

        private void Start()
        {
            initialized = true;
            InitializeStudentRun();
        }

        private void OnEnable()
        {
            if (initialized)
            {
                StopAllCoroutines();
                waiting = false;
                retryOption = null;
                accumulator = 0;
                InitializeStudentRun();
            }
        }

        private void InitializeStudentRun()
        {
            content = JsonUtility.FromJson<BrawlContent>(sample.text);
            if (!authored)
                throw new InvalidOperationException("Missing authored UI. Run Hierarchy Authoring setup in Editor.");
            root = authored.root;
            authored.BeginPass();
            BuildShell();
            practice = PracticeRunClient.FromPage("MONSTER_BRAWL");
            if (practice == null)
                ResetRun();
            else
                StartCoroutine(LoadPractice(false));
        }

        private void BuildShell()
        {
            Box(root, 0, 0, 1280, 720, Pale);
            Box(root, 0, 0, 1280, 111, Ink);
            Label(root, "MONSTER BRAWL", 34, 18, 540, 46, 39, Color.white, true);
            subtitle = Label(root, "Vườn tinh thể  ·  Chu vi và diện tích", 37, 68, 620, 27, 22, Mint);
            health = Meter("MÁU", 668, new Color32(255, 218, 217, 255), out healthFill);
            xp = Meter("TINH THỂ", 864, new Color32(213, 236, 250, 255), out xpFill);
            Box(root, 1060, 24, 186, 62, new Color32(255, 230, 169, 255));
            Label(root, "SINH TỒN", 1073, 42, 80, 24, 16, Ink, true);
            time = Label(root, "", 1156, 37, 86, 36, 21, Ink, true);

            field = Box(root, 32, 139, BrawlRun.Width, BrawlRun.Height, Arena).rectTransform;
            if (!field.GetComponent<RectMask2D>())
                field.gameObject.AddComponent<RectMask2D>();
            DrawGarden();
            footer = Label(root, "", 34, 652, 808, 42, 20, Muted, true);

            aura = Circle(field, 10, new Color32(128, 241, 186, 15));
            attack = UiKit.Panel("Attack", field, 0, 0, 1, 3, Amber);
            attack.raycastTarget = false;
            crystals = new Image[BrawlRun.MaxCrystals];
            for (int i = 0; i < crystals.Length; i++)
            {
                crystals[i] = UiKit.Panel("Tinh thể", field, 0, 0, 11, 11, new Color32(126, 223, 255, 255));
                crystals[i].raycastTarget = false;
                crystals[i].rectTransform.localRotation = Quaternion.Euler(0, 0, 45);
            }
            enemies = new Image[BrawlRun.MaxMonsters];
            for (int i = 0; i < enemies.Length; i++)
                enemies[i] = Character(field, 30, EnemyColor);
            player = Character(field, 40, Mint);
        }

        private void DrawGarden()
        {
            for (int x = 31; x < BrawlRun.Width; x += 54)
                for (int y = 30; y < BrawlRun.Height; y += 54)
                    Box(field, x, y, 2, 2, new Color32(61, 105, 111, 255));
            var border = new Color32(54, 87, 96, 255);
            Box(field, 12, 12, BrawlRun.Width - 24, 2, border);
            Box(field, 12, BrawlRun.Height - 14, BrawlRun.Width - 24, 2, border);
            Box(field, 12, 12, 2, BrawlRun.Height - 24, border);
            Box(field, BrawlRun.Width - 14, 12, 2, BrawlRun.Height - 24, border);
            Label(field, "VƯỜN TINH THỂ", 28, 20, 310, 29, 18, new Color32(174, 212, 214, 255), true);
        }

        private TextMeshProUGUI Meter(string title, int x, Color color, out Image fill)
        {
            Box(root, x, 24, 186, 62, color);
            Label(root, title, x + 13, 34, 110, 22, 16, Ink, true);
            Box(root, x + 13, 65, 160, 7, new Color32(195, 203, 209, 255));
            fill = Box(root, x + 13, 65, 160, 7, Ink);
            return Label(root, "", x + 121, 31, 63, 29, 19, Ink, true);
        }

        private void ResetRun()
        {
            run = new BrawlRun(content);
            accumulator = 0;
            keyboardMoved = pointerMoved = false;
            ShowPhase();
        }

        private void ShowPhase()
        {
            sidebar = authored.Show(run.Phase.ToString());
            Debug.Log(
                $"MB_PHASE {run.Phase} time={run.TimeAlive:F2} xp={run.Xp} correct={run.Correct} answered={run.Answered}");
            switch (run.Phase)
            {
                case BrawlPhase.Welcome:
                    Head("Sống sót trong vườn", "Né quái, nhặt tinh thể và trả lời câu hỏi để chọn kỹ năng mới.");
                    Label(sidebar, "Sống 40 giây và trả lời đủ ba câu để hoàn thành.", 24, 225, 329, 68, 21, Ink, true);
                    Primary("Bắt đầu", () =>
                    {
                        run.Begin();
                        ShowPhase();
                    });
                    break;
                case BrawlPhase.Quiz:
                case BrawlPhase.Feedback:
                    ShowQuestion();
                    break;
                case BrawlPhase.Upgrade:
                    ShowUpgrades();
                    break;
                case BrawlPhase.Arena:
                    Head("Đang chiến đấu", "Vũ khí tự tấn công quái gần bạn. Đến gần tinh thể xanh để nhặt XP.");
                    Label(sidebar, "Kỹ năng", 24, 213, 329, 24, 19, Violet, true);
                    for (int i = 0; i < content.upgrades.Length; i++)
                        Label(sidebar, $"{content.upgrades[i].name}   Cấp {run.UpgradeRanks[i]}",
                            24, 248 + i * 44, 329, 36, 20, Ink);
                    Label(sidebar, "Né quái để giữ máu.", 24, 422, 329, 34, 21, Green, true);
                    break;
                default:
                    ShowResult();
                    break;
            }

            footer.text = run.Phase == BrawlPhase.Quiz
                || run.Phase == BrawlPhase.Feedback
                || run.Phase == BrawlPhase.Upgrade
                ? "Trận đấu đang tạm dừng."
                : "Di chuyển bằng WASD, phím mũi tên hoặc giữ chuột trên đấu trường.";
            Render();
        }

        private IEnumerator LoadPractice(bool replay)
        {
            waiting = true;
            sidebar = authored.Show("Loading");
            Head("Đang mở bộ câu hỏi", "Bộ câu hỏi được lấy từ lớp của bạn.");
            bool loaded = false;
            if (replay)
                yield return practice.Replay(success => loaded = success);
            else
                yield return practice.Load(success => loaded = success);
            waiting = false;
            if (!loaded || practice.Data.questions.Length != 3)
            {
                sidebar = authored.Show("Error");
                Head("Chưa mở được bộ", "Hãy thử lại hoặc quay về Chơi tự chọn để mở lượt mới.");
                Primary("Thử lại", () =>
                {
                    if (!waiting)
                        StartCoroutine(LoadPractice(replay));
                });
                yield break;
            }

            content.questions = Array.ConvertAll(practice.Data.questions, question => new BrawlQuestion
            {
                text = question.text,
                choices = Array.ConvertAll(question.options, option => option.text),
                answer = -1
            });
            subtitle.text = practice.Data.title;
            retryOption = null;
            ResetRun();
        }

        private void ChooseAnswer(int option)
        {
            if (waiting)
                return;
            if (practice == null)
            {
                run.Answer(option);
                ShowPhase();
                return;
            }
            if (retryOption.HasValue && retryOption.Value != option)
            {
                practiceStatus.text = "Chọn lại đáp án vừa nộp để thử lại.";
                return;
            }

            StartCoroutine(GradePractice(option));
        }

        private IEnumerator GradePractice(int option)
        {
            waiting = true;
            retryOption = option;
            practiceStatus.text = "Đang kiểm tra đáp án…";
            int index = run.QuestionIndex;
            int answer = -1;
            string explanation = null;
            yield return practice.Grade(index, option, (correct, reason) =>
            {
                answer = correct;
                explanation = reason;
            });
            waiting = false;
            if (answer < 0)
            {
                practiceStatus.text = "Chưa nhận phản hồi. Bấm lại đáp án vừa chọn.";
                yield break;
            }
            retryOption = null;
            content.questions[index].answer = answer;
            content.questions[index].explanation = explanation ?? "";
            run.Answer(option);
            ShowPhase();
        }

        private void ShowQuestion()
        {
            bool feedback = run.Phase == BrawlPhase.Feedback;
            var question = run.Question;
            Label(
                sidebar,
                $"CÂU {run.QuestionIndex + 1}/{content.questions.Length}",
                24,
                21,
                329,
                28,
                17,
                Violet,
                true);
            Label(sidebar, question.text, 24, 53, 329, 92, 28, Ink, true);
            for (int i = 0; i < question.choices.Length; i++)
            {
                int option = i;
                bool correct = feedback && i == question.answer;
                string marker = correct ? "  ·  Đúng" : feedback && i == run.SelectedAnswer ? "  ·  Bạn chọn" : "";
                var choice = Button($"{(char)('A'
                    + i)}.  {question.choices[i]}{marker}", 148 + 55 * i, correct ? Green : Violet,
                    () => ChooseAnswer(option));
                if (feedback)
                    choice.enabled = false;
            }
            if (!feedback)
                practiceStatus = Label(sidebar, "", 24, 389, 340, 50, 18, Ink, true);
            if (!feedback)
            {
                Label(sidebar, "Trả lời đúng để chọn một nâng cấp.", 24, 329, 329, 54, 20, Muted);
                return;
            }

            bool earned = run.SelectedAnswer == question.answer;
            Label(
                sidebar,
                earned ? "Chính xác! Có nâng cấp mới." : "Chưa đúng. Xem giải thích nhé.",
                24,
                314,
                329,
                29,
                20,
                Ink,
                true);
            Label(sidebar, question.explanation, 24, 348, 329, 69, 20, Muted);
            Primary(earned ? "Chọn nâng cấp" : "Vào đấu trường", () =>
            {
                run.Acknowledge();
                ShowPhase();
            });
        }

        private void ShowUpgrades()
        {
            Head("Chọn kỹ năng", "Chọn một nâng cấp để chuẩn bị cho đợt quái tiếp theo.");
            for (int i = 0; i < content.upgrades.Length; i++)
            {
                int type = i;
                var item = content.upgrades[i];
                Button(item.name, 172 + i * 93, i == 2 ? Green : Violet, () =>
                {
                    run.Upgrade(type);
                    Debug.Log($"MB_UPGRADE {type} rank={run.UpgradeRanks[type]}");
                    ShowPhase();
                });
                Label(sidebar, item.description, 25, 221 + i * 93, 326, 26, 17, Muted);
            }
        }

        private void ShowResult()
        {
            bool winner = run.Phase == BrawlPhase.Won;
            if (practice != null)
                StartCoroutine(practice.Finish(winner));
            Head(winner ? "Vườn đã an toàn!" : "Bạn đã hết máu",
                winner ? "Bạn đã sống sót và hoàn thành ba câu hỏi." : "Hãy nhặt tinh thể để có thêm cơ hội nâng cấp.");
            Label(sidebar, $"{run.Correct}/{run.Answered} câu đúng", 24, 228, 329, 40, 27, Ink, true);
            Label(
                sidebar,
                $"{run.Xp} tinh thể  ·  {Mathf.FloorToInt(run.TimeAlive)} giây",
                24,
                283,
                329,
                40,
                22,
                Muted);
            if (practice != null || !Application.isPlaying)
                Button("Trở về bộ câu hỏi", 370, Green, practice == null ? null : practice.ReturnToSet);
            Primary("Chơi lại", () =>
            {
                if (practice == null)
                    ResetRun();
                else if (!waiting)
                    StartCoroutine(LoadPractice(true));
            });
            Debug.Log(
                $"MB_RESULT {(winner
                    ? "won"
                    : "lost")} correct={run.Correct} answered={run.Answered} xp={run.Xp} seconds={Mathf.FloorToInt(run.TimeAlive)} health={run.Health}");
        }

        private Vector2 Movement(out bool pointer)
        {
            pointer = false;
            var keys = Keyboard.current;
            if (keys != null)
            {
                int x = (keys.dKey.isPressed || keys.rightArrowKey.isPressed ? 1 : 0) -
                    (keys.aKey.isPressed || keys.leftArrowKey.isPressed ? 1 : 0);
                int y = (keys.sKey.isPressed || keys.downArrowKey.isPressed ? 1 : 0) -
                    (keys.wKey.isPressed || keys.upArrowKey.isPressed ? 1 : 0);
                if (x != 0 || y != 0)
                    return new Vector2(x, y);
            }

            var mouse = Mouse.current;
            if (mouse == null || !mouse.leftButton.isPressed ||
                !RectTransformUtility.RectangleContainsScreenPoint(field, mouse.position.ReadValue()) ||
                !RectTransformUtility.ScreenPointToLocalPointInRectangle(
                    field,
                    mouse.position.ReadValue(),
                    null,
                    out Vector2 p))
                return Vector2.zero;
            pointer = true;
            return Vector2.ClampMagnitude((new Vector2(p.x, -p.y) - run.Player) / 12, 1);
        }

        private void Update()
        {
            if (GameSettingsPanel.IsOpen)
                return;
            if (run == null || run.Phase != BrawlPhase.Arena)
                return;
            accumulator += Mathf.Min(Time.unscaledDeltaTime, .2f);
            Vector2 move = Movement(out bool pointer);
            Vector2 before = run.Player;
            while (accumulator >= BrawlRun.Step && run.Phase == BrawlPhase.Arena)
            {
                run.Tick(move);
                accumulator -= BrawlRun.Step;
            }
            if (move.sqrMagnitude > 0 && before != run.Player)
            {
                if (pointer && !pointerMoved)
                {
                    pointerMoved = true;
                    Debug.Log("MB_MOVE pointer");
                }
                if (!pointer && !keyboardMoved)
                {
                    keyboardMoved = true;
                    Debug.Log("MB_MOVE keyboard");
                }
            }
            if (run.Phase == BrawlPhase.Arena)
                Render();
            else
            {
                accumulator = 0;
                ShowPhase();
            }
        }

        private void Render()
        {
            health.text = $"{run.Health}/{run.MaxHealth}";
            healthFill.rectTransform.sizeDelta = new Vector2(160f * run.Health / run.MaxHealth, 7);
            int goal = content.xpGates[Mathf.Min(run.Answered, content.xpGates.Length - 1)];
            xp.text = goal > run.Xp ? $"{run.Xp}/{goal}" : run.Xp.ToString();
            xpFill.rectTransform.sizeDelta = new Vector2(160f * Mathf.Clamp01((float)run.Xp / content.xpGates[^1]), 7);
            time.text = $"{Mathf.FloorToInt(run.TimeAlive)}/{content.duration:0} s";
            DrawActors();
        }

        private void DrawActors()
        {
            Place(aura, run.Player, content.pickupRadius * 2);
            Place(player, run.Player, 40);
            for (int i = 0; i < enemies.Length; i++)
            {
                bool active = i < run.Monsters.Count;
                enemies[i].gameObject.SetActive(active);
                if (!active)
                    continue;
                var monster = run.Monsters[i];
                enemies[i].color = monster.Runner ? Amber : EnemyColor;
                Place(enemies[i], monster.Position, monster.Runner ? 26 : 30);
            }
            for (int i = 0; i < crystals.Length; i++)
            {
                bool active = i < run.Crystals.Count;
                crystals[i].gameObject.SetActive(active);
                if (active)
                    Place(crystals[i], run.Crystals[i], 11);
            }

            bool flash = run.Phase == BrawlPhase.Arena && run.AttackFlash > 0;
            attack.gameObject.SetActive(flash);
            if (!flash)
                return;
            Vector2 delta = run.AttackTarget - run.Player;
            attack.rectTransform.anchoredPosition = new Vector2(run.Player.x, -run.Player.y);
            attack.rectTransform.sizeDelta = new Vector2(delta.magnitude, 4);
            attack.rectTransform.localRotation = Quaternion.Euler(0, 0, -Mathf.Atan2(delta.y, delta.x) * Mathf.Rad2Deg);
        }

        private static void Place(Image image, Vector2 p, float size)
        {
            image.rectTransform.anchoredPosition = new Vector2(p.x - size / 2, -p.y + size / 2);
            image.rectTransform.sizeDelta = Vector2.one * size;
        }

        private Image Character(Transform parent, float size, Color color)
        {
            var character = Circle(parent, size, color);
            Box(character.transform, size * .26f, size * .31f, size * .14f, size * .22f, Ink);
            Box(character.transform, size * .60f, size * .31f, size * .14f, size * .22f, Ink);
            return character;
        }

        private Image Circle(Transform parent, float size, Color color)
        {
            var circle = UiKit.Panel("Circle", parent, 0, 0, size, size, color, theme.circle);
            circle.type = Image.Type.Simple;
            circle.raycastTarget = false;
            return circle;
        }

        private Image Box(Transform parent, float x, float y, float w, float h, Color color)
        {
            var image = UiKit.Panel("Panel", parent, x, y, w, h, color, theme.rounded);
            image.raycastTarget = false;
            return image;
        }

        private TextMeshProUGUI Label(
            Transform parent,
            string text,
            float x,
            float y,
            float w,
            float h,
            int size,
            Color color,
            bool bold = false)
            => UiKit.Text(parent, text, x, y, w, h, theme, size, color, bold);

        private void Head(string title, string subtitle)
        {
            Label(sidebar, title, 24, 24, 329, 73, 34, Ink, true);
            Label(sidebar, subtitle, 24, 99, 329, 72, 21, Muted);
        }

        private Button Button(string label, float y, Color color, System.Action action)
            => UiKit.Button(sidebar, label, 24, y, 329, 45, theme, action, color);

        private void Primary(string label, System.Action action) => Button(label, 428, Violet, action);
    }
}
