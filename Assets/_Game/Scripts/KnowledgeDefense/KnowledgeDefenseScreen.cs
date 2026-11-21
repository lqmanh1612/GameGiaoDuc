using System;
using System.Collections;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Practice;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.KnowledgeDefense
{
    public sealed class KnowledgeDefenseScreen : MonoBehaviour
    {
        public LearningTheme theme;
        public TextAsset sample;

        private static readonly Color Ink = new Color32(28, 37, 67, 255);
        private static readonly Color Muted = new Color32(78, 91, 117, 255);
        private static readonly Color Indigo = new Color32(72, 66, 170, 255);
        private static readonly Color Frost = new Color32(31, 108, 151, 255);
        private static readonly Color Golden = new Color32(251, 222, 140, 255);
        private static readonly Color Mint = new Color32(220, 243, 226, 255);

        private DefenseContent content;
        private DefenseRun run;
        private RectTransform root, map, controls;
        private TextMeshProUGUI waveCounter, coinCounter, healthCounter, mapCaption;
        private Image[] enemies, beams;
        private Image range;
        private Button[] pads;
        private int selectedType, selectedPad = -1;
        private float accumulator;
        private string buildNotice;

        private PracticeRunClient practice;
        private bool waiting;
        private int? retryOption;
        private TextMeshProUGUI practiceStatus;
        private TextMeshProUGUI subtitle;

        private void Start()
        {
            content = JsonUtility.FromJson<DefenseContent>(sample.text);
            var gameUi = new GameObject("Knowledge Defense UI", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            var canvas = gameUi.GetComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = gameUi.GetComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1280, 720);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.Expand;
            root = UiKit.Rect("Game", canvas.transform, 0, 0, 1280, 720);
            root.anchorMin = root.anchorMax = root.pivot = new Vector2(.5f, .5f);
            root.anchoredPosition = Vector2.zero;
            DrawShell();
            practice = PracticeRunClient.FromPage("KNOWLEDGE_DEFENSE");
            if (practice == null) StartOver();
            else StartCoroutine(LoadPractice(false));
        }

        private void DrawShell()
        {
            Panel("Background", root, 0, 0, 1280, 720, new Color32(246, 246, 253, 255));
            Panel("Topbar", root, 0, 0, 1280, 112, Ink);
            Label(root, "KNOWLEDGE DEFENSE", 36, 22, 550, 38, 35, Color.white, true);
            subtitle = Label(root, "Bảo vệ thư viện • Ôn tập phân số", 38, 69, 550, 24, 20, new Color32(215, 216, 244, 255));
            waveCounter = Counter("ĐỢT", 731, new Color32(223, 217, 255, 255));
            coinCounter = Counter("XU", 902, Golden);
            healthCounter = Counter("MÁU", 1073, new Color32(255, 221, 224, 255));

            Panel("Field", root, 34, 133, 764, 535, Color.white);
            Label(root, "Sân phòng thủ", 56, 149, 300, 34, 26, Ink, true);
            mapCaption = Label(root, "", 57, 596, 709, 49, 19, Muted);
            map = Panel("Battlefield", root, 43, 194, 746, 391, Mint).rectTransform;
            for (int row = 0; row < 7; row++)
                for (int col = 0; col < 13; col++)
                    Block(map, col * 56 + 4, row * 54 + 4, 54, 52,
                        (row + col) % 2 == 0 ? new Color32(207, 236, 215, 255) : Mint);
            Color pathBorder = new Color32(184, 151, 104, 255);
            Color pathFill = new Color32(241, 212, 154, 255);
            for (int i = 1; i < DefenseRun.Route.Length; i++)
                DrawRoad(DefenseRun.Route[i - 1], DefenseRun.Route[i], 48, pathBorder);
            for (int i = 1; i < DefenseRun.Route.Length; i++)
                DrawRoad(DefenseRun.Route[i - 1], DefenseRun.Route[i], 36, pathFill);
            Label(map, "CỔNG", 14, 50, 117, 24, 16, Ink, true);
            Label(map, "THƯ VIỆN", 635, 102, 105, 23, 15, Ink, true);
            Block(map, 709, 122, 29, 56, Ink);
            Block(map, 717, 132, 14, 35, Golden);

            range = UiKit.Panel("Tower range", map, 0, 0, 1, 1, new Color32(89, 78, 178, 36), theme.circle);
            range.type = Image.Type.Simple;
            range.raycastTarget = false;
            pads = new Button[DefenseRun.Pads.Length];
            for (int i = 0; i < pads.Length; i++)
            {
                int index = i;
                Vector2 p = DefenseRun.Pads[i];
                pads[i] = Action(map, "+", p.x - 24, p.y - 24, 48, 48,
                    new Color32(64, 110, 87, 255), () => OnPad(index));
                pads[i].image.sprite = theme.circle;
                pads[i].image.type = Image.Type.Simple;
            }

            enemies = new Image[Mathf.Max(content.waves[0].count, content.waves[1].count, content.waves[2].count)];
            for (int i = 0; i < enemies.Length; i++)
            {
                var dot = UiKit.Panel("Enemy", map, 0, 0, 23, 23, Indigo, theme.circle);
                dot.type = Image.Type.Simple;
                dot.raycastTarget = false;
                Block(dot.transform, 5, 7, 4, 5, Color.white);
                Block(dot.transform, 14, 7, 4, 5, Color.white);
                enemies[i] = dot;
            }

            beams = new Image[pads.Length];
            for (int i = 0; i < beams.Length; i++) beams[i] = Block(map, 0, 0, 1, 3, Color.white);
            Label(root, "Màn thử cục bộ • Điểm và xu chỉ có hiệu lực trong lượt này", 36, 685, 860, 24, 17, Muted);
        }

        private void DrawRoad(Vector2 a, Vector2 b, float width, Color color)
        {
            Block(map, Mathf.Min(a.x, b.x) - width / 2, Mathf.Min(a.y, b.y) - width / 2,
                Mathf.Abs(b.x - a.x) + width, Mathf.Abs(b.y - a.y) + width, color);
        }

        private TextMeshProUGUI Counter(string title, int x, Color background)
        {
            Panel(title, root, x, 26, 161, 58, background);
            Label(root, title, x + 13, 46, 65, 20, 17, Ink, true);
            return Label(root, "", x + 74, 41, 83, 32, 24, Ink, true);
        }

        private void StartOver()
        {
            run = new DefenseRun(content);
            selectedType = 0;
            selectedPad = -1;
            accumulator = 0;
            buildNotice = "";
            Show();
        }

        private void Show()
        {
            if (controls) Destroy(controls.gameObject);
            controls = Panel("Controls", root, 819, 133, 427, 535, Color.white).rectTransform;
            RefreshMap();
            switch (run.Phase)
            {
                case DefensePhase.Welcome:
                    Heading("Giữ vững thư viện", "Trả lời đúng để kiếm xu, dùng xu xây tháp và bảo vệ thư viện qua ba đợt quái.");
                    Label(controls, "Mỗi đợt có 3 câu hỏi. Bạn có sẵn 60 xu để dựng tháp đầu tiên.", 26, 240, 375, 120, 22, Muted);
                    Primary("Bắt đầu chơi", () => { run.Begin(); Show(); });
                    break;
                case DefensePhase.Quiz:
                case DefensePhase.Feedback:
                    ShowQuestion();
                    break;
                case DefensePhase.Build:
                    ShowBuild();
                    break;
                case DefensePhase.Wave:
                    Heading("Đang phòng thủ", "Tháp tự bắn khi quái vào tầm. Mỗi quái lọt vào thư viện làm mất 1 máu.");
                    Label(controls, "Hết đợt, bạn sẽ làm nhóm câu hỏi tiếp theo hoặc xem kết quả.", 26, 255, 375, 110, 21, Muted);
                    break;
                case DefensePhase.Won:
                case DefensePhase.Lost:
                    ShowResults();
                    break;
            }
        }

        private IEnumerator LoadPractice(bool replay)
        {
            waiting = true;
            if (controls) Destroy(controls.gameObject);
            controls = Panel("Controls", root, 819, 133, 427, 535, Color.white).rectTransform;
            Heading("Đang mở bộ câu hỏi", "Bộ câu hỏi được lấy từ lớp của bạn.");
            bool loaded = false;
            if (replay) yield return practice.Replay(success => loaded = success);
            else yield return practice.Load(success => loaded = success);
            waiting = false;
            if (!loaded || practice.Data.questions.Length != 9)
            {
                Destroy(controls.gameObject);
                controls = Panel("Controls", root, 819, 133, 427, 535, Color.white).rectTransform;
                Heading("Chưa mở được bộ", "Hãy thử lại hoặc quay về Chơi tự chọn để mở lượt mới.");
                Primary("Thử lại", () => { if (!waiting) StartCoroutine(LoadPractice(replay)); });
                yield break;
            }

            content.questions = Array.ConvertAll(practice.Data.questions, question => new SampleQuestion
            {
                text = question.text, choices = Array.ConvertAll(question.options, option => option.text), answer = -1
            });
            subtitle.text = practice.Data.title;
            retryOption = null;
            StartOver();
        }

        private void ChooseAnswer(int option)
        {
            if (waiting) return;
            if (practice == null) { run.Answer(option); Show(); return; }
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
            int index = run.QuestionNumber;
            int answer = -1;
            string explanation = null;
            yield return practice.Grade(index, option, (correct, reason) => { answer = correct; explanation = reason; });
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
            Show();
        }

        private void ShowQuestion()
        {
            bool feedback = run.Phase == DefensePhase.Feedback;
            Label(controls, $"CÂU {run.QuestionNumber + 1}/{content.questions.Length}  ·  ĐỢT {run.WaveNumber}", 26, 23, 375, 25, 17, Indigo, true);
            Label(controls, run.Question.text, 26, 60, 375, 101, 29, Ink, true);
            for (int i = 0; i < run.Question.choices.Length; i++)
            {
                int option = i;
                string marker = feedback && i == run.Question.answer ? "  ·  Đúng" :
                    feedback && i == run.ChosenAnswer ? "  ·  Bạn chọn" : "";
                var answer = Action(controls, $"{(char)('A' + i)}.  {run.Question.choices[i]}{marker}",
                    26, 170 + 58 * i, 375, 47, feedback && i == run.Question.answer ? new Color32(29, 116, 73, 255) : Indigo,
                    () => ChooseAnswer(option));
                if (feedback) answer.enabled = false;
            }

            if (!feedback && practice != null)
                practiceStatus = Label(controls, "", 24, 413, 340, 50, 18, Ink, true);
            if (!feedback)
            {
                Label(controls, $"Trả lời đúng được +{content.answerReward} xu.", 26, 373, 375, 44, 20, Muted);
                return;
            }

            string outcome = run.ChosenAnswer == run.Question.answer ? $"Chính xác! +{content.answerReward} xu" : "Chưa đúng. +0 xu";
            Label(controls, outcome, 26, 346, 375, 29, 22, Ink, true);
            Label(controls, run.Question.explanation, 26, 385, 375, 73, 20, Muted);
            Primary(run.Answered % DefenseRun.QuestionsPerWave == 0 ? "Sang phần xây tháp" : "Câu tiếp theo",
                () => { run.Continue(); buildNotice = ""; Show(); });
        }

        private void ShowBuild()
        {
            Label(controls, "Chuẩn bị phòng thủ", 26, 25, 375, 45, 29, Ink, true);
            Label(controls, "Chọn loại tháp rồi bấm ô + trên bản đồ.", 26, 78, 375, 48, 20, Muted);
            for (int i = 0; i < content.towers.Length; i++)
            {
                int type = i;
                var rule = content.towers[i];
                string indicator = selectedPad < 0 && selectedType == i ? "  ·  Đang chọn" : "";
                Action(controls, $"{rule.label} · {rule.cost} xu{indicator}", 26, 139 + i * 79, 375, 45,
                    TowerColor(type), () => { selectedType = type; selectedPad = -1; buildNotice = ""; Show(); });
                Label(controls, rule.description, 29, 187 + i * 79, 369, 25, 16, Muted);
            }

            var selected = selectedPad >= 0 ? run.AtPad(selectedPad) : null;
            if (selected != null)
            {
                string title = content.towers[selected.Type].label;
                Label(controls, $"{title} · Cấp {selected.Rank}", 26, 306, 375, 29, 21, Ink, true);
                if (selected.Rank == 1)
                    Action(controls, $"Nâng cấp · {content.upgradeCost} xu", 26, 343, 375, 42, TowerColor(selected.Type), () =>
                    {
                        buildNotice = run.Upgrade(selectedPad) ? "Đã nâng cấp tháp." : "Bạn chưa đủ xu nâng cấp.";
                        Show();
                    });
            }

            Label(controls, buildNotice, 26, 402, 375, 32, 19, Ink, true);
            Primary($"Bắt đầu đợt {run.WaveNumber}", () => { run.BeginWave(); accumulator = 0; Show(); });
        }

        private void ShowResults()
        {
            bool won = run.Phase == DefensePhase.Won;
            if (practice != null) StartCoroutine(practice.Finish(won));
            Heading(won ? "Thư viện an toàn!" : "Thư viện thất thủ", won
                ? "Bạn đã vượt qua cả ba đợt quái." : "Hãy thử đặt tháp sát các khúc cua để tháp có thêm thời gian tấn công.");
            Label(controls, $"{run.Correct}/{run.Answered} câu đúng", 26, 251, 375, 39, 28, Ink, true);
            Label(controls, $"Qua {run.WavesCleared}/{content.waves.Length} đợt · Còn {run.Health} máu",
                26, 306, 375, 55, 23, Muted);
            if (practice != null)
                Action(controls, "Trở về bộ câu hỏi", 26, 402, 375, 48, Frost, practice.ReturnToSet);
            Primary("Chơi lại", () =>
            {
                if (practice == null) StartOver();
                else if (!waiting) StartCoroutine(LoadPractice(true));
            });
            Debug.Log($"KD_RESULT {(won ? "won" : "lost")} correct={run.Correct} answered={run.Answered} waves={run.WavesCleared} health={run.Health}");
        }

        private void OnPad(int index)
        {
            if (run.Phase != DefensePhase.Build) return;
            selectedPad = index;
            var tower = run.AtPad(index);
            if (tower == null)
            {
                if (!run.Place(index, selectedType))
                {
                    selectedPad = -1;
                    buildNotice = "Bạn chưa đủ xu xây tháp này.";
                }
                else
                {
                    buildNotice = "Đã xây tháp.";
                }
            }
            else
            {
                buildNotice = "";
            }
            Show();
        }

        private void RefreshMap()
        {
            waveCounter.text = $"{run.WaveNumber}/{content.waves.Length}";
            coinCounter.text = run.Coins.ToString();
            healthCounter.text = $"{run.Health}/{content.startHealth}";
            bool building = run.Phase == DefensePhase.Build;
            var inspected = building && selectedPad >= 0 ? run.AtPad(selectedPad) : null;
            range.gameObject.SetActive(inspected != null);
            if (inspected != null)
            {
                float radius = run.Range(inspected);
                Vector2 p = DefenseRun.Pads[selectedPad];
                range.rectTransform.anchoredPosition = new Vector2(p.x - radius, radius - p.y);
                range.rectTransform.sizeDelta = Vector2.one * radius * 2;
            }

            for (int i = 0; i < pads.Length; i++)
            {
                var tower = run.AtPad(i);
                pads[i].enabled = building;
                pads[i].image.color = tower == null ? new Color32(64, 110, 87, 255) : TowerColor(tower.Type);
                pads[i].GetComponentInChildren<TextMeshProUGUI>().text =
                    tower == null ? "+" : (tower.Type == 0 ? "T" : "B") + tower.Rank;
            }
            mapCaption.text = building ? "Bấm một tháp đã xây để xem tầm đánh và nâng cấp." :
                "Quái di chuyển từ cổng bên trái về phía thư viện.";
            RefreshEnemies();
        }

        private void Update()
        {
            if (run == null || run.Phase != DefensePhase.Wave) return;
            accumulator += Mathf.Min(Time.unscaledDeltaTime, 0.2f);
            while (accumulator >= DefenseRun.Step && run.Phase == DefensePhase.Wave)
            {
                run.Tick();
                accumulator -= DefenseRun.Step;
            }
            if (run.Phase != DefensePhase.Wave)
            {
                selectedPad = -1;
                Show();
                return;
            }
            healthCounter.text = $"{run.Health}/{content.startHealth}";
            mapCaption.text = $"Đợt {run.WaveNumber} · Quái đã xử lý {run.ResolvedEnemies}/{content.waves[run.WaveNumber - 1].count}";
            RefreshEnemies();
        }

        private void RefreshEnemies()
        {
            bool active = run.Phase == DefensePhase.Wave;
            for (int i = 0; i < enemies.Length; i++)
            {
                bool visible = active && i < run.Enemies.Count;
                enemies[i].gameObject.SetActive(visible);
                if (!visible) continue;
                Vector2 p = run.Position(run.Enemies[i].Distance);
                enemies[i].rectTransform.anchoredPosition = new Vector2(p.x - 11, -p.y + 11);
                enemies[i].color = run.Enemies[i].SlowFactor < 1 ? Frost : Indigo;
            }

            for (int i = 0; i < beams.Length; i++)
            {
                bool visible = active && i < run.Towers.Count && run.Towers[i].Target != null &&
                    run.Towers[i].Cooldown > content.towers[run.Towers[i].Type].interval - 0.09f;
                beams[i].gameObject.SetActive(visible);
                if (!visible) continue;
                var tower = run.Towers[i];
                Vector2 a = DefenseRun.Pads[tower.Pad], b = run.Position(tower.Target.Distance);
                Vector2 offset = b - a;
                var rt = beams[i].rectTransform;
                rt.anchoredPosition = new Vector2(a.x, -a.y);
                rt.sizeDelta = new Vector2(offset.magnitude, 3);
                rt.localRotation = Quaternion.Euler(0, 0, -Mathf.Atan2(offset.y, offset.x) * Mathf.Rad2Deg);
                beams[i].color = tower.Type == 0 ? new Color32(175, 118, 48, 255) : Frost;
            }
        }

        private void Heading(string title, string subtitle)
        {
            Label(controls, title, 26, 42, 375, 58, 34, Ink, true);
            Label(controls, subtitle, 26, 122, 375, 108, 23, Muted);
        }

        private void Primary(string title, System.Action action) => Action(controls, title, 26, 468, 375, 48, Indigo, action);
        private Color TowerColor(int type) => type == 0 ? Indigo : Frost;
        private Image Panel(string name, Transform parent, float x, float y, float w, float h, Color color)
            => UiKit.Panel(name, parent, x, y, w, h, color, theme.rounded);

        private static Image Block(Transform parent, float x, float y, float w, float h, Color color)
        {
            var image = UiKit.Panel("Decoration", parent, x, y, w, h, color);
            image.raycastTarget = false;
            return image;
        }

        private TextMeshProUGUI Label(Transform parent, string text, float x, float y, float w, float h, int size, Color color, bool bold = false)
            => UiKit.Text(parent, text, x, y, w, h, theme, size, color, bold);

        private Button Action(Transform parent, string text, float x, float y, float w, float h, Color color, System.Action action)
        {
            var button = UiKit.Button(parent, text, x, y, w, h, theme, action, color);
            var label = button.GetComponentInChildren<TextMeshProUGUI>();
            label.rectTransform.anchoredPosition = new Vector2(6, -6);
            label.rectTransform.sizeDelta = new Vector2(w - 12, h - 12);
            return button;
        }
    }
}
