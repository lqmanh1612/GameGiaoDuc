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
        public AuthoredUiLayout authored;
        public Sprite[] mapArt, towerArt, terrainArt;
        public DefenseFeedback feedback;
        static readonly Color Ink = new Color32(36, 63, 73, 255),
            Muted = new Color32(99, 121, 128, 255),
            Indigo = new Color32(8, 125, 122, 255),
            Frost = new Color32(31, 108, 151, 255),
            Golden = new Color32(251, 222, 140, 255);
        DefenseContent content;
        DefenseRun run;
        RectTransform root, map, controls;
        RectTransform[] terrains;
        Button[][] mapPads;
        Image[][] padIcons, padBadges;
        TextMeshProUGUI[][] padRanks;
        TextMeshProUGUI waveCounter, coinCounter, healthCounter, mapCaption, subtitle, practiceStatus;
        Image[] enemies, healthBars;
        Image range;
        DefenseVfxGraphic[] effects, statusEffects;
        bool[] seenFx = new bool[6];
        int selectedMap, selectedDifficulty = 1, selectedType, selectedPad = -1;
        float accumulator;
        int speed = 1;
        bool paused;
        string buildNotice = "";
        PracticeRunClient practice;
        bool waiting;
        int? retryOption;
        static readonly Color[] TowerColors = {
            new Color32(8, 125, 122, 255),
            new Color32(40, 135, 200, 255),
            new Color32(180, 92, 38, 255),
            new Color32(139, 82, 194, 255),
            new Color32(66, 113, 78, 255),
            new Color32(209, 87, 48, 255)
            };
        bool initialized;

        void Start()
        {
            initialized = true;
            InitializeStudentRun();
        }

        void OnEnable()
        {
            if (initialized)
            {
                StopAllCoroutines();
                waiting = false;
                retryOption = null;
                InitializeStudentRun();
            }
        }

        void InitializeStudentRun()
        {
            if (feedback)
                feedback.ResetRun();
            content = JsonUtility.FromJson<DefenseContent>(sample.text);
            run = new DefenseRun(content, selectedMap, selectedDifficulty);
            if (!authored)
                throw new InvalidOperationException("Missing authored defense UI");
            root = authored.root;
            authored.BeginPass();
            DrawShell();
            practice = PracticeRunClient.FromPage("KNOWLEDGE_DEFENSE");
            if (practice == null)
                StartOver();
            else
                StartCoroutine(LoadPractice(false));
        }

        Sprite TowerSprite(int type) => towerArt != null && type < towerArt.Length ? towerArt[type] : theme.circle;

        Sprite MapSprite(int index) => mapArt != null && index < mapArt.Length ? mapArt[index] : null;

        Color TowerColor(int type) => TowerColors[Mathf.Clamp(type, 0, TowerColors.Length - 1)];

        Image Visual(Transform parent, Sprite sprite, float x, float y, float w, float h)
        {
            var i = UiKit.Panel("Artwork", parent, x, y, w, h, Color.white, sprite);
            i.sprite = sprite;
            i.type = Image.Type.Simple;
            i.raycastTarget = false;
            return i;
        }

        void DrawShell()
        {
            Panel("Background", root, 0, 0, 1600, 900, new Color32(239, 247, 244, 255));
            Panel("Topbar", root, 0, 0, 1600, 112, Ink);
            Label(root, "KNOWLEDGE DEFENSE", 36, 22, 610, 38, 33, Color.white, true);
            subtitle = Label(root, "Bảo vệ thư viện tri thức", 38, 69, 630, 24, 19, new Color32(211, 235, 229, 255));
            waveCounter = Counter("ĐỢT", 1048, new Color32(221, 237, 231, 255));
            coinCounter = Counter("XU", 1219, Golden);
            healthCounter = Counter("MÁU", 1390, new Color32(255, 221, 224, 255));
            Panel("Field", root, 24, 133, 1110, 700, Color.white);
            Label(root, "Thư viện và tuyến phòng thủ", 56, 149, 700, 34, 25, Ink, true);
            mapCaption = Label(root, "", 57, 780, 1050, 49, 18, Muted);
            map = Panel("Battlefield", root, 34, 194, 1090, 570, new Color32(207, 236, 215, 255)).rectTransform;
            terrains = new RectTransform[content.maps.Length];
            mapPads = new Button[terrains.Length][];
            padIcons = new Image[terrains.Length][];
            padBadges = new Image[terrains.Length][];
            padRanks = new TextMeshProUGUI[terrains.Length][];
            for (int m = 0; m < terrains.Length; m++)
            {
                var data = content.maps[m];
                var terrain = Panel("Map — " + data.label, map, 0, 0, 1090, 570, Color.white).rectTransform;
                terrains[m] = terrain;
                Visual(terrain, MapSprite(m), 0, 0, 1090, 570);
                DrawTerrain(terrain, data, m);
                foreach (float width in new[] { 43f, 31f })
                {
                    Color pathColor = width > 40 ? new Color32(150, 122, 87, 255) : new Color32(239, 216, 161, 255);
                    for (int j = 1; j < data.route.Length; j++)
                        Road(terrain, data.route[j - 1], data.route[j], width, pathColor);
                    foreach (var joint in data.route)
                    {
                        var cap = Visual(terrain, theme.circle, joint.x - width / 2, joint.y - width / 2, width, width);
                        cap.color = pathColor;
                    }
                }
                var first = data.route[0];
                Label(terrain, "CỔNG", first.x - 12, first.y - 47, 100, 20, 14, Ink, true);
                var last = data.route[data.route.Length - 1];
                Block(terrain, last.x - 14, last.y - 23, 28, 46, Ink);
                Block(terrain, last.x - 7, last.y - 13, 14, 27, Golden);
                Label(terrain, "ĐÍCH", Mathf.Max(0, last.x - 37), last.y + 26, 70, 20, 14, Ink, true);
                mapPads[m] = new Button[data.pads.Length];
                padIcons[m] = new Image[data.pads.Length];
                padBadges[m] = new Image[data.pads.Length];
                padRanks[m] = new TextMeshProUGUI[data.pads.Length];
                for (int j = 0; j < data.pads.Length; j++)
                {
                    int index = j;
                    var p = data.pads[j];
                    var b = Action(
                        terrain,
                        "+",
                        p.x - 27,
                        p.y - 27,
                        54,
                        54,
                        new Color32(231, 245, 233, 255),
                        () => OnPad(index));
                    b.name = "Build pad " + (j + 1);
                    b.image.sprite = theme.circle;
                    b.image.type = Image.Type.Simple;
                    b.GetComponentInChildren<TextMeshProUGUI>(true).color = Ink;
                    mapPads[m][j] = b;
                    if (Array.IndexOf(data.vantagePads ?? Array.Empty<int>(), j) >= 0)
                        Label(
                            b.transform,
                            "CAO",
                            2,
                            -19,
                            50,
                            19,
                            14,
                            Golden,
                            true).alignment = TextAlignmentOptions.Center;
                    padIcons[m][j] = Visual(b.transform, TowerSprite(0), 3, 3, 48, 48);
                    var badge = Panel("Tower rank badge", b.transform, 5, 35, 44, 20, Ink);
                    badge.raycastTarget = false;
                    padBadges[m][j] = badge;
                    padRanks[m][j] = Label(badge.transform, "", 0, 0, 44, 20, 14, Color.white, true);
                    padRanks[m][j].alignment = TextAlignmentOptions.Center;
                }
            }
            range = UiKit.Panel("Range indicator", map, 0, 0, 1, 1, new Color32(8, 125, 122, 40), theme.circle);
            range.raycastTarget = false;
            range.type = Image.Type.Simple;
            int pool = 0;
            foreach (var wave in content.waves)
                pool = Mathf.Max(pool, wave.count);
            enemies = new Image[pool];
            healthBars = new Image[pool];
            statusEffects = new DefenseVfxGraphic[pool];
            for (int i = 0; i < pool; i++)
            {
                var enemy = UiKit.Panel(
                    "Enemy " + (i + 1),
                    map,
                    0,
                    0,
                    26,
                    26,
                    new Color32(125, 72, 139, 255),
                    theme.circle);
                enemy.type = Image.Type.Simple;
                enemy.raycastTarget = false;
                Block(enemy.transform, 5, 7, 5, 6, Color.white);
                Block(enemy.transform, 16, 7, 5, 6, Color.white);
                enemies[i] = enemy;
                healthBars[i] = Block(enemy.transform, 0, -5, 26, 3, new Color32(73, 185, 109, 255));
                statusEffects[i] = Effect(enemy.transform, 26, 26);
            }
            effects = new DefenseVfxGraphic[96];
            for (int i = 0; i < effects.Length; i++)
                effects[i] = Effect(map, 1090, 570);
            Label(
                root,
                "Đúng đáp án giúp có xu. Chiến thắng còn cần vị trí và phối hợp trụ.",
                36,
                865,
                1450,
                24,
                17,
                Muted);
        }

        void Road(Transform parent, Vector2 a, Vector2 b, float width, Color color)
        {
            // Mono and WebAssembly may round the preview scaling by one float ULP.
            // Integral slot IDs match on both; actual authored geometry keeps precision.
            float slotX = Mathf.RoundToInt(a.x), slotY = Mathf.RoundToInt(a.y);
            var rt = Block(parent, slotX, slotY, Vector2.Distance(a, b), width, color).rectTransform;
            // Road layout is authored in the prefab; preserve Inspector edits during Play.
            if (authored.authoring)
            {
                rt.pivot = new Vector2(0, .5f);
                rt.anchoredPosition = new Vector2(a.x, -a.y);
                rt.localRotation = Quaternion.Euler(0, 0, -Mathf.Atan2(b.y - a.y, b.x - a.x) * Mathf.Rad2Deg);
            }
        }

        TextMeshProUGUI Counter(string title, int x, Color color)
        {
            Panel(title, root, x, 26, 161, 58, color);
            Label(root, title, x + 13, 46, 65, 20, 17, Ink, true);
            return Label(root, "", x + 74, 41, 83, 32, 24, Ink, true);
        }

        void StartOver()
        {
            if (feedback)
                feedback.ResetRun();
            Array.Clear(seenFx, 0, seenFx.Length);
            run = new DefenseRun(content, selectedMap, selectedDifficulty);
            selectedType = 0;
            selectedPad = -1;
            accumulator = 0;
            speed = 1;
            paused = false;
            buildNotice = "";
            Show();
        }

        void Show()
        {
            Debug.Log(
                $"KD_PHASE {run.Phase} wave={run.WaveNumber} coins={run.Coins} health={run.Health} map={run.Map.id} difficulty={run.Difficulty.id}");
            controls = authored.Show(run.Phase.ToString());
            RefreshMap();
            if (Application.isPlaying && feedback)
                feedback.Sync(run.Map.id, run.Phase, run.Health, paused);
            switch (run.Phase)
            {
                case DefensePhase.Welcome:
                    ShowWelcome();
                    break;
                case DefensePhase.Quiz:
                case DefensePhase.Feedback:
                    ShowQuestion();
                    break;
                case DefensePhase.Build:
                    ShowBuild();
                    break;
                case DefensePhase.Wave:
                    Heading(
                        "Đang phòng thủ",
                        run.Map.label
                            + " · "
                            + run.Difficulty.label
                            + "\nMáu quái: "
                            + Mathf.RoundToInt(run.WaveHealth));
                    Label(
                        controls,
                        "Quái vào thư viện làm mất 1 máu. Hãy xem cách trụ phối hợp để điều chỉnh ở đợt tiếp theo.",
                        26,
                        236,
                        375,
                        100,
                        20,
                        Muted);
                    Action(controls, paused ? "Tiếp tục trận" : "Tạm dừng", 26, 530, 180, 48, Indigo, () =>
                    {
                        paused = !paused;
                        Show();
                    });
                    Action(controls, "Tốc độ " + speed + "x", 221, 530, 180, 48, Frost, () =>
                    {
                        speed = speed == 1 ? 2 : 1;
                        Show();
                    });
                    break;
                case DefensePhase.Won:
                case DefensePhase.Lost:
                    ShowResults();
                    break;
            }
        }

        void ShowWelcome()
        {
            Label(controls, "CHỌN MAP & ĐỘ KHÓ", 26, 8, 1100, 34, 30, Ink, true);
            for (int i = 0; i < content.maps.Length; i++)
            {
                int index = i;
                float x = 26 + 495 * i;
                var data = content.maps[i];
                var b = Action(
                    controls,
                    "",
                    x,
                    54,
                    465,
                    350,
                    selectedMap == i ? Indigo : new Color32(221, 235, 228, 255),
                    () =>
                    {
                        selectedMap = index;
                        StartOver();
                    });
                b.name = "Map choice — " + data.id;
                Visual(b.transform, MapSprite(i), 5, 5, 455, 244);
                for (int j = 1; j < data.route.Length; j++)
                {
                    var a = data.route[j - 1];
                    var z = data.route[j];
                    Road(
                        b.transform,
                        new Vector2(5 + a.x * 455 / 1090, 5 + a.y * 244 / 570),
                        new Vector2(5 + z.x * 455 / 1090, 5 + z.y * 244 / 570),
                        5,
                        new Color32(191, 147, 80, 255));
                }
                var title = Label(
                    b.transform,
                    data.label + (selectedMap == i ? " · Đã chọn" : ""),
                    12,
                    257,
                    441,
                    27,
                    22,
                    Ink,
                    true);
                var description = Label(b.transform, data.description, 12, 299, 441, 44, 16, Ink);
                title.color = description.color = selectedMap == i ? Color.white : Ink;
            }
            Label(controls, "Độ khó", 26, 420, 200, 25, 20, Ink, true);
            for (int i = 0; i < content.difficulties.Length; i++)
            {
                int index = i;
                var d = content.difficulties[i];
                var b = Action(
                    controls,
                    d.label + (selectedDifficulty == i ? " · Đã chọn" : ""),
                    26 + i * 242,
                    455,
                    228,
                    48,
                    selectedDifficulty == i ? Indigo : Frost,
                    () =>
                    {
                        selectedDifficulty = index;
                        StartOver();
                    });
                b.name = "Difficulty — " + d.id;
            }
            Label(
                controls,
                $"Khởi đầu {run.Coins} xu · Đúng +{run.Reward} xu · Máu quái x{run.Map.healthFactor * run.Difficulty.enemyHealth:0.00}",
                26,
                519,
                1100,
                30,
                21,
                Ink,
                true);
            Label(
                controls,
                "3 đợt · 9 lượt hỏi. Xây và nâng trụ giữa các đợt. Trả lời đúng không tự bảo đảm chiến thắng.",
                26,
                564,
                1100,
                64,
                18,
                Muted);
            Action(controls, "Vào trận →", 1152, 578, 330, 58, Indigo, () =>
            {
                run.Begin();
                Show();
            });
        }

        private IEnumerator LoadPractice(bool replay)
        {
            waiting = true;
            controls = authored.Show("Loading");
            Heading("Đang mở bộ câu hỏi", "Bộ câu hỏi được lấy từ lớp của bạn.");
            bool loaded = false;
            if (replay)
                yield return practice.Replay(success => loaded = success);
            else
                yield return practice.Load(success => loaded = success);
            waiting = false;
            if (!loaded || practice.Data.questions.Length != 9)
            {
                controls = authored.Show("Error");
                Heading("Chưa mở được bộ", "Hãy thử lại hoặc quay về Chơi tự chọn để mở lượt mới.");
                Primary("Thử lại", () =>
                {
                    if (!waiting)
                        StartCoroutine(LoadPractice(replay));
                });
                yield break;
            }

            content.questions = Array.ConvertAll(practice.Data.questions, question => new SampleQuestion
            {
                text = question.text,
                choices = Array.ConvertAll(question.options, option => option.text),
                answer = -1
            });
            subtitle.text = practice.Data.title;
            retryOption = null;
            StartOver();
        }

        private void ChooseAnswer(int option)
        {
            if (waiting)
                return;
            if (practice == null)
            {
                run.Answer(option);
                Show();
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
            int index = run.QuestionNumber;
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
            Show();
        }

        private void ShowQuestion()
        {
            bool feedback = run.Phase == DefensePhase.Feedback;
            Label(
                controls,
                $"CÂU {run.QuestionNumber + 1}/{content.questions.Length}  ·  ĐỢT {run.WaveNumber}",
                26,
                23,
                375,
                25,
                17,
                Indigo,
                true);
            Label(controls, run.Question.text, 26, 60, 375, 85, 27, Ink, true);
            for (int i = 0; i < run.Question.choices.Length; i++)
            {
                int option = i;
                string marker = feedback && i == run.Question.answer ? "  ·  Đúng" :
                    feedback && i == run.ChosenAnswer ? "  ·  Bạn chọn" : "";
                var answer = Action(controls, $"{(char)('A' + i)}.  {run.Question.choices[i]}{marker}",
                    26, 158
                        + 46 * i, 375, 40, feedback && i == run.Question.answer
                            ? new Color32(29, 116, 73, 255)
                            : Indigo,
                    () => ChooseAnswer(option));
                if (feedback)
                    answer.enabled = false;
            }

            if (!feedback)
                practiceStatus = Label(controls, "", 24, 413, 340, 50, 18, Ink, true);
            if (!feedback)
            {
                Label(controls, $"Trả lời đúng được +{run.Reward} xu.", 26, 373, 375, 44, 20, Muted);
                return;
            }

            string outcome = run.ChosenAnswer == run.Question.answer
                ? $"Chính xác! +{run.Reward} xu"
                : "Chưa đúng. +0 xu";
            Label(controls, outcome, 26, 346, 375, 29, 22, Ink, true);
            Label(controls, run.Question.explanation, 26, 385, 375, 200, 20, Muted);
            Primary(run.Answered % DefenseRun.QuestionsPerWave == 0 ? "Sang phần xây tháp" : "Câu tiếp theo",
                () =>
                {
                    run.Continue();
                    buildNotice = "";
                    Show();
                });
        }


        void ShowBuild()
        {
            Label(controls, "Xây tuyến phòng thủ", 26, 20, 375, 38, 28, Ink, true);
            Label(controls, "Chọn trụ → bấm ô +. Bấm trụ đã xây để nâng cấp.", 26, 62, 375, 34, 18, Muted);
            for (int i = 0; i < content.towers.Length; i++)
            {
                int type = i;
                var r = content.towers[i];
                float x = 26 + (i % 2) * 194, y = 108 + (i / 2) * 65;
                var b = Action(controls, "", x, y, 181, 57, TowerColor(type), () =>
                {
                    selectedType = type;
                    selectedPad = -1;
                    buildNotice = "";
                    Show();
                });
                b.name = "Tower choice — " + r.id;
                Visual(b.transform, TowerSprite(type), 3, 3, 49, 49);
                Label(b.transform, r.label, 56, 4, 120, 22, 18, Color.white, true);
                Label(b.transform, r.cost + " xu · " + r.role, 56, 28, 120, 23, 14, Color.white);
            }
            var tower = selectedPad >= 0 ? run.AtPad(selectedPad) : null;
            var rule = content.towers[tower?.Type ?? selectedType];
            Label(
                controls,
                rule.label + (tower != null ? " · Cấp " + tower.Rank : " · Đang chọn"),
                26,
                311,
                375,
                27,
                21,
                Ink,
                true);
            Label(
                controls,
                tower == null
                    ? rule.description
                    : $"Đánh {run.Damage(tower):0} · Tầm {run.Range(tower):0} · Nhịp {rule.interval:0.00}s{(run.HighGround(tower.Pad)
                        ? " · Điểm cao +20 tầm"
                        : "")}",
                26,
                344,
                375,
                150,
                17,
                Muted);
            if (tower != null)
            {
                var up = Action(
                    controls,
                    tower.Rank < 3 ? "Nâng · " + run.UpgradePrice(tower) + " xu" : "Đã tối đa",
                    26,
                    559,
                    181,
                    36,
                    Indigo,
                    () =>
                    {
                        buildNotice = run.Upgrade(selectedPad) ? "Đã nâng cấp." : "Chưa đủ xu nâng cấp.";
                        Show();
                    });
                up.interactable = tower.Rank < 3 && run.Coins >= run.UpgradePrice(tower);
                Action(controls, "Bán · " + run.SellPrice(tower) + " xu", 220, 559, 181, 36, Frost, () =>
                {
                    run.Sell(selectedPad);
                    selectedPad = -1;
                    buildNotice = "Đã bán, hoàn 65% vốn.";
                    Show();
                });
                string[] priorities = { "Đầu hàng", "Máu cao", "Gần trụ" };
                Action(controls, "Ưu tiên: " + priorities[(int)tower.Priority], 26, 600, 220, 28, Ink, () =>
                {
                    run.CyclePriority(selectedPad);
                    Show();
                });
            }
            Label(controls, buildNotice, 250, 599, 150, 29, 15, Ink, true);
            Primary("Bắt đầu đợt " + run.WaveNumber, () =>
            {
                run.BeginWave();
                accumulator = 0;
                paused = false;
                Show();
            });
        }

        void ShowResults()
        {
            bool won = run.Phase == DefensePhase.Won;
            if (practice != null)
                StartCoroutine(practice.Finish(won));
            Heading(
                won ? "Thư viện an toàn!" : "Thử một chiến thuật mới",
                run.Map.label
                    + " · "
                    + run.Difficulty.label
                    + "\n"
                    + (won
                        ? "Bạn đã bảo vệ qua cả ba đợt!"
                        : "Đáp án đúng vẫn được lưu. Thử bom/điện kết hợp băng ở khúc cua."));
            Label(controls, $"{run.Correct}/{run.Answered} câu đúng", 26, 251, 375, 39, 28, Ink, true);
            Label(controls, $"Qua {run.WavesCleared}/3 đợt · Còn {run.Health} máu", 26, 306, 375, 55, 22, Muted);
            if (practice != null || !Application.isPlaying)
                Action(
                    controls,
                    "Trở về bộ câu hỏi",
                    26,
                    567,
                    375,
                    48,
                    Frost,
                    practice == null ? null : practice.ReturnToSet);
            Primary("Chơi lại / đổi map", () =>
            {
                if (practice == null)
                    StartOver();
                else if (!waiting)
                    StartCoroutine(LoadPractice(true));
            });
            Debug.Log(
                $"KD_RESULT {(won
                    ? "won"
                    : "lost")} correct={run.Correct} answered={run.Answered} waves={run.WavesCleared} health={run.Health} map={run.Map.id} difficulty={run.Difficulty.id}");
        }

        void OnPad(int index)
        {
            if (run.Phase != DefensePhase.Build)
                return;
            selectedPad = index;
            if (run.AtPad(index) == null)
            {
                if (!run.Place(index, selectedType))
                {
                    selectedPad = -1;
                    buildNotice = "Chưa đủ xu cho trụ này.";
                }
                else
                    buildNotice = "Đã xây trụ.";
            }
            else
                buildNotice = "";
            Show();
        }

        void RefreshMap()
        {
            waveCounter.text = $"{run.WaveNumber}/3";
            coinCounter.text = run.Coins.ToString();
            healthCounter.text = $"{run.Health}/{run.Difficulty.health}";
            for (int i = 0; i < terrains.Length; i++)
                terrains[i].gameObject.SetActive(i == selectedMap);
            bool building = run.Phase == DefensePhase.Build;
            var inspected = building && selectedPad >= 0 ? run.AtPad(selectedPad) : null;
            range.gameObject.SetActive(inspected != null);
            if (inspected != null)
            {
                float radius = run.Range(inspected);
                var p = run.PadPoints[selectedPad];
                range.rectTransform.anchoredPosition = new Vector2(p.x - radius, radius - p.y);
                range.rectTransform.sizeDelta = Vector2.one * radius * 2;
            }
            for (int i = 0; i < mapPads[selectedMap].Length; i++)
            {
                var t = run.AtPad(i);
                var b = mapPads[selectedMap][i];
                b.interactable = building;
                b.image.color = t == null ? new Color32(223, 242, 224, 255) : TowerColor(t.Type);
                padIcons[selectedMap][i].gameObject.SetActive(t != null);
                if (t != null)
                    padIcons[selectedMap][i].sprite = TowerSprite(t.Type);
                b.GetComponentInChildren<TextMeshProUGUI>(true).text = t == null ? "+" : "";
                padBadges[selectedMap][i].gameObject.SetActive(t != null);
                padRanks[selectedMap][i].text = t == null ? "" : "Lv" + t.Rank;
            }
            mapCaption.text = run.Map.label
                + " · "
                + run.Difficulty.label
                + " · "
                + (building
                    ? "Điểm CAO +20 tầm. Chọn khúc cua để đánh nhiều lượt; băng hỗ trợ bom/điện."
                    : "Quái đi từ CỔNG tới ĐÍCH.");
            RefreshEnemies();
        }

        void Update()
        {
            if (run == null)
                return;
            if (feedback)
                feedback.Sync(run.Map.id, run.Phase, run.Health, paused);
            if (GameSettingsPanel.IsOpen)
                return;
            if (run.Phase == DefensePhase.Wave && !paused)
                foreach (var fx in effects)
                    if (fx.gameObject.activeSelf)
                        fx.Advance(Mathf.Min(Time.unscaledDeltaTime, .2f) * speed);
            if (run.Phase != DefensePhase.Wave || paused)
                return;
            accumulator += Mathf.Min(Time.unscaledDeltaTime, .2f) * speed;
            while (accumulator >= DefenseRun.Step && run.Phase == DefensePhase.Wave)
            {
                int previousHealth = run.Health;
                run.Tick();
                accumulator -= DefenseRun.Step;
                foreach (var hit in run.Hits)
                    DrawHit(hit);
                if (feedback)
                {
                    feedback.Hurt(previousHealth, run.Health);
                    feedback.AdvanceCombat(DefenseRun.Step);
                }
            }
            if (run.Phase != DefensePhase.Wave)
            {
                selectedPad = -1;
                Show();
                return;
            }
            healthCounter.text = $"{run.Health}/{run.Difficulty.health}";
            mapCaption.text = $"{run.Map.label} · Đợt {run.WaveNumber} · Đã xử lý {run.ResolvedEnemies}/{content.waves[run.WaveNumber
                - 1].count}";
            RefreshEnemies();
        }

        DefenseVfxGraphic Effect(Transform parent, float width, float height)
        {
            var rect = UiKit.Rect("Projectile / impact template", parent, 0, 0, width, height);
            var fx = rect.GetComponent<DefenseVfxGraphic>();
            if (!fx && authored.authoring)
                fx = rect.gameObject.AddComponent<DefenseVfxGraphic>();
            if (!fx)
                throw new InvalidOperationException("Missing authored projectile graphic");
            fx.raycastTarget = false;
            fx.gameObject.SetActive(false);
            return fx;
        }

        void DrawHit(DefenseRun.Hit hit)
        {
            if (feedback)
                feedback.Shot(hit.Type, content.towers[hit.Type].id, hit.Area);
            foreach (var fx in effects)
                if (!fx.gameObject.activeSelf)
                {
                    fx.Begin(hit);
                    if (!seenFx[hit.Type])
                    {
                        seenFx[hit.Type] = true;
                        Debug.Log("KD_VFX_FAMILY " + hit.Type);
                    }
                    return;
                }
        }

        void DrawTerrain(Transform parent, DefenseMap data, int mapIndex)
        {
            if (data.terrain == null)
                return;
            foreach (var t in data.terrain)
            {
                int index = t.kind == "water"
                    ? (mapIndex == 1 ? 5 : 0)
                    : t.kind == "grove" ? 1 : t.kind == "ruin" ? 3 : mapIndex == 2 ? 4 : 2;
                var image = Visual(parent, terrainArt[index], t.x, t.y, t.width, t.height);
                image.name = "Terrain — " + t.kind;
            }
        }

        void RefreshEnemies()
        {
            bool active = run.Phase == DefensePhase.Wave;
            foreach (var fx in effects)
                if (!active)
                    fx.gameObject.SetActive(false);
            for (int i = 0; i < enemies.Length; i++)
            {
                bool visible = active && i < run.Enemies.Count;
                enemies[i].gameObject.SetActive(visible);
                if (!visible)
                    continue;
                var e = run.Enemies[i];
                var p = run.Position(e.Distance);
                enemies[i].rectTransform.anchoredPosition = new Vector2(p.x - 13, -p.y + 13);
                enemies[i].color = new Color32(125, 72, 139, 255);
                healthBars[i].rectTransform.sizeDelta = new Vector2(26 * Mathf.Clamp01(e.Health / e.MaxHealth), 3);
                statusEffects[i].Status(e.BurnUntil > run.Time, e.SlowUntil > run.Time);
            }
        }

        void Heading(string title, string text)
        {
            Label(controls, title, 26, 32, 375, 65, 30, Ink, true);
            Label(controls, text, 26, 115, 375, 114, 21, Muted);
        }

        void Primary(string title, Action action) => Action(controls, title, 26, 633, 375, 48, Indigo, action);

        Image Panel(
            string name,
            Transform parent,
            float x,
            float y,
            float w,
            float h,
            Color color) => UiKit.Panel(name, parent, x, y, w, h, color, theme.rounded);

        static Image Block(Transform parent, float x, float y, float w, float h, Color color)
        {
            var i = UiKit.Panel("Decoration", parent, x, y, w, h, color);
            i.raycastTarget = false;
            return i;
        }

        TextMeshProUGUI Label(
            Transform parent,
            string text,
            float x,
            float y,
            float w,
            float h,
            int size,
            Color color,
            bool bold = false) => UiKit.Text(parent, text, x, y, w, h, theme, size, color, bold);

        Button Action(Transform parent, string text, float x, float y, float w, float h, Color color, Action action)
        {
            var b = UiKit.Button(parent, text, x, y, w, h, theme, action, color);
            if (!Application.isPlaying)
            {
                var t = b.GetComponentInChildren<TextMeshProUGUI>();
                t.rectTransform.anchoredPosition = new Vector2(6, -6);
                t.rectTransform.sizeDelta = new Vector2(w - 12, h - 12);
            }
            return b;
        }
    }
}
