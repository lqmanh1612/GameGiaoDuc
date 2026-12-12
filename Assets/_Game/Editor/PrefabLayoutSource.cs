using static UnityEngine.Object;
using System;
using System.Linq;
using GameGiaoDuc.Slice;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class PrefabLayoutSource
    {
        public Transform transform;
        public LearningTheme theme;
        public Button nodePrefab, answerPrefab;
        public RectTransform root, body, overlay;
        private CanvasGroup group;
        private TextMeshProUGUI status, timerText;
        private Image timerFill;
        private ScrollRect pathScroll;
        private TMP_InputField username, password, endpoint;
        public string Screen { get; private set; }

        public float ScrollPosition => pathScroll ? pathScroll.verticalNormalizedPosition : 1;

        public void Initialize()
        {
            var canvas = new GameObject(
                "LearningCanvas",
                typeof(Canvas),
                typeof(CanvasScaler),
                typeof(GraphicRaycaster));
            canvas.transform.SetParent(transform, false);
            canvas.GetComponent<Canvas>().renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = canvas.GetComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1280, 720);
            scaler.matchWidthOrHeight = .5f;
            root = UiKit.Rect("SafeArea", canvas.transform, 0, 0, 1280, 720);
            root.anchorMin = root.anchorMax = root.pivot = new Vector2(.5f, .5f);
            root.anchoredPosition = Vector2.zero;
            UiKit.Panel("Background", root, 0, 0, 1280, 720, theme.background);
            UiKit.Text(root, "QUIZ / HÀNH TRÌNH TRI THỨC", 48, 24, 750, 40, theme, 26, theme.primary, true);
            UiKit.Text(root, "Mỗi bài học, thêm một điều mới", 48, 66, 800, 26, theme, 18, theme.muted);
            Button motion = null;
            motion = UiKit.Button(root, "Hiệu ứng: "
                + (PlayerPrefs.GetInt("reducedMotion", 0) == 0 ? "bật" : "tắt"), 980, 28, 252, 48, theme, () =>
            {
                PlayerPrefs.SetInt("reducedMotion", PlayerPrefs.GetInt("reducedMotion", 0) == 0 ? 1 : 0);
                PlayerPrefs.Save();
                motion.GetComponentInChildren<TextMeshProUGUI>().text = "Hiệu ứng: "
                    + (PlayerPrefs.GetInt("reducedMotion", 0) == 0 ? "bật" : "tắt");
            }, theme.muted);
            body = UiKit.Rect("ScreenContainer", root, 48, 116, 1184, 560);
            group = body.gameObject.AddComponent<CanvasGroup>();
            status = UiKit.Text(root, "", 48, 682, 1184, 28, theme, 18, theme.muted);
            overlay = UiKit.Rect("Overlay", root, 0, 0, 1280, 720);
            overlay.gameObject.SetActive(false);
        }

        public void Busy(bool value)
        {
            group.interactable = !value;
            status.text = value ? "Đang tải…" : "";
        }

        private void Clear(string screen)
        {
            Screen = screen;
            pathScroll = null;
            timerText = null;
            timerFill = null;
            foreach (Transform child in body.Cast<Transform>().ToArray())
            {
                child.gameObject.SetActive(false);
                DestroyImmediate(child.gameObject);
            }
            CloseModal();
        }

        public void Splash()
        {
            Clear("splash");
            UiKit.Text(body, "Đang kết nối với hành trình học tập…", 150, 160, 900, 80, theme, 36, null, true);
        }

        public void Login(string url, Action<string, string, string> submit)
        {
            Clear("login");
            var card = UiKit.Panel("LoginCard", body, 292, 0, 600, 550, Color.white, theme.rounded).transform;
            UiKit.Text(card, "Chào mừng bạn trở lại", 32, 24, 536, 56, theme, 34, null, true);
            UiKit.Text(card, "Đăng nhập để lưu hành trình học tập.", 32, 86, 536, 40, theme, 22, theme.muted);
            UiKit.Text(card, "Tên đăng nhập", 32, 138, 536, 30, theme, 20);
            username = UiKit.Input(card, "Nhập tên đăng nhập", 32, 174, 536, theme);
            username.text = "demo";
            UiKit.Text(card, "Mật khẩu", 32, 238, 536, 30, theme, 20);
            password = UiKit.Input(card, "Nhập mật khẩu", 32, 274, 536, theme, true);
            if (Application.platform != RuntimePlatform.WebGLPlayer)
            {
                endpoint = UiKit.Input(card, "Địa chỉ API", 32, 346, 536, theme);
                endpoint.text = url;
            }
            else
                endpoint = null;
            UiKit.Button(
                card,
                "Đăng nhập",
                32,
                420,
                536,
                58,
                theme,
                () => submit(username.text, password.text, endpoint ? endpoint.text : url));
            UiKit.Text(card, "Tài khoản được cấp cho bản học thử.", 32, 492, 536, 32, theme, 18, theme.muted);
        }

        public void Topics(TopicsDto data, Action<TopicDto> choose, Action history, Action logout)
        {
            Clear("topics");
            UiKit.Text(body, "Bạn muốn khám phá điều gì?", 0, 0, 850, 58, theme, 38, null, true);
            UiKit.Button(body, "Lịch sử", 850, 0, 150, 48, theme, history);
            UiKit.Button(body, "Đăng xuất", 1016, 0, 168, 48, theme, logout, theme.muted);
            if (data.topics.Length == 0)
                UiKit.Text(body, "Chưa có chủ đề được xuất bản.", 0, 140, 900, 70, theme, 26);
            UiKit.Scroll(body, 0, 86, 1184, 470, Mathf.Ceil(data.topics.Length / 2f) * 180, out var content);
            for (int i = 0; i < data.topics.Length; i++)
            {
                var topic = data.topics[i];
                var card = UiKit.Panel(
                    "Topic",
                    content,
                    (i % 2) * 600,
                    (i / 2) * 180,
                    580,
                    156,
                    Color.white,
                    theme.rounded).transform;
                UiKit.Text(card, topic.title, 24, 20, 530, 48, theme, 30, null, true);
                UiKit.Button(card, "Mở lộ trình  →", 24, 88, 530, 48, theme, () => choose(topic));
            }
        }

        public void Path(
            PathDto path,
            float position,
            Action<PathLevelDto> select,
            Action back,
            Action history,
            Action logout)
        {
            Clear("path");
            var info = UiKit.Panel("TopicInfo", body, 0, 0, 302, 550, Color.white, theme.rounded).transform;
            UiKit.Text(info, "LỘ TRÌNH HỌC TẬP", 24, 24, 254, 28, theme, 18, theme.primary, true);
            UiKit.Text(info, path.topic.title, 24, 68, 254, 100, theme, 34, null, true);
            UiKit.Text(
                info,
                path.completedLevels + " / " + path.totalLevels + " bài đã hoàn thành",
                24,
                184,
                254,
                66,
                theme,
                22,
                theme.muted);
            UiKit.Panel("Track", info, 24, 264, 254, 10, theme.background, theme.rounded);
            UiKit.Panel(
                "Progress",
                info,
                24,
                264,
                254 * (path.totalLevels == 0 ? 0 : (float)path.completedLevels / path.totalLevels),
                10,
                theme.primary,
                theme.rounded);
            UiKit.Button(info, "Chủ đề khác", 24, 316, 254, 50, theme, back);
            UiKit.Button(info, "Lịch sử", 24, 382, 254, 50, theme, history, theme.muted);
            UiKit.Button(info, "Đăng xuất", 24, 448, 254, 50, theme, logout, theme.muted);
            float total = path.units.Sum(u => 100 + Mathf.Max(1, u.levels.Length) * 156f);
            pathScroll = UiKit.Scroll(body, 334, 0, 850, 550, total, out var content);
            float y = 0;
            if (path.units.Length == 0)
                UiKit.Text(content, "Chủ đề này chưa có bài học.", 24, 80, 770, 60, theme, 28);
            foreach (var unit in path.units)
            {
                UiKit.Panel("UnitHeader", content, 0, y, 818, 74, Color.white, theme.rounded);
                UiKit.Text(
                    content,
                    "CHƯƠNG " + unit.order + "   /   " + unit.title,
                    24,
                    y + 20,
                    770,
                    40,
                    theme,
                    27,
                    null,
                    true);
                y += 96;
                if (unit.levels.Length == 0)
                {
                    UiKit.Text(content, "Chưa có bài học được xuất bản.", 24, y, 760, 52, theme, 22, theme.muted);
                    y += 156;
                }
                for (int i = 0; i < unit.levels.Length; i++)
                {
                    var level = unit.levels[i];
                    float x = i % 2 == 0 ? 190 : 430;
                    if (i < unit.levels.Length - 1)
                        UiKit.Panel("Connector", content, x + 45, y + 86, 6, 80, new Color32(208, 220, 225, 255));
                    var button = Instantiate(nodePrefab, content);
                    var rect = (RectTransform)button.transform;
                    rect.anchorMin = rect.anchorMax = new Vector2(0, 1);
                    rect.pivot = new Vector2(.5f, .5f);
                    rect.anchoredPosition = new Vector2(x + 48, -y - 48);
                    rect.sizeDelta = new Vector2(96, 96);
                    button.name = "LevelNode-" + level.id;
                    button.image.color = !level.available
                        ? theme.disabled
                        : level.completed ? theme.gold : level.isUnlocked ? theme.primary : theme.disabled;
                    var label = button.GetComponentInChildren<TextMeshProUGUI>();
                    label.text = level.isUnlocked ? (i + 1).ToString() : "";
                    label.fontSizeMax = 32;
                    if (!level.isUnlocked)
                    {
                        var shackle = UiKit.Panel(
                            "LockLoop",
                            button.transform,
                            31,
                            21,
                            34,
                            34,
                            Color.white,
                            theme.circle);
                        shackle.raycastTarget = false;
                        var hole = UiKit.Panel(
                            "LockHole",
                            button.transform,
                            37,
                            27,
                            22,
                            24,
                            theme.disabled,
                            theme.circle);
                        hole.raycastTarget = false;
                        var plate = UiKit.Panel(
                            "LockPlate",
                            button.transform,
                            25,
                            42,
                            46,
                            34,
                            Color.white,
                            theme.rounded);
                        plate.raycastTarget = false;
                    }
                    button.onClick.RemoveAllListeners();
                    button.onClick.AddListener(() => select(level));
                    if (level.available && level.isUnlocked && !level.completed)
                    {
                        var ring = UiKit.Panel(
                            "CurrentPulse",
                            button.transform,
                            -10,
                            -10,
                            116,
                            116,
                            new Color(theme.primary.r, theme.primary.g, theme.primary.b, .16f),
                            theme.circle);
                        ring.raycastTarget = false;
                        ring.transform.SetAsFirstSibling();
                        ring.gameObject.AddComponent<UiPulse>();
                    }
                    UiKit.Text(
                        content,
                        level.title,
                        x - 100,
                        y + 102,
                        300,
                        56,
                        theme,
                        22,
                        null,
                        true).alignment = TextAlignmentOptions.Center;
                    UiKit.Text(
                        content,
                        !level.available
                            ? "Chưa hỗ trợ"
                            : level.completed
                                ? level.bestStars + " / 3 sao"
                                : level.isUnlocked ? "Sẵn sàng học" : "Hoàn thành bài trước",
                        x - 100,
                        y + 158,
                        300,
                        24,
                        theme,
                        17,
                        theme.muted).alignment = TextAlignmentOptions.Center;
                    y += 202;
                }
            }
            content.sizeDelta = new Vector2(850, Mathf.Max(y + 20, 550));
            Canvas.ForceUpdateCanvases();
            pathScroll.verticalNormalizedPosition = position;
        }

        public void Detail(PathLevelDto level, Action start)
        {
            ModalBase();
            var card = UiKit.Panel("LevelDetail", overlay, 340, 130, 600, 470, Color.white, theme.rounded).transform;
            UiKit.Text(card, level.title, 32, 28, 536, 70, theme, 34, null, true);
            UiKit.Text(card, level.description, 32, 112, 536, 114, theme, 22, theme.muted);
            var mode = level.gameMode == "CLASSIC_QUIZ"
                ? "Classic Quiz"
                : level.gameMode == "TRUE_FALSE"
                    ? "Đúng / Sai"
                    : level.gameMode == "MATCHING_PAIRS" ? "Ghép cặp" : "Mode chưa hỗ trợ";
            UiKit.Text(
                card,
                mode
                    + "  ·  "
                    + level.count
                    + " câu  ·  "
                    + level.seconds
                    + " giây/câu\nMục tiêu: "
                    + level.passPercent
                    + "% đúng   |   Tốt nhất: "
                    + level.bestStars
                    + "/3 sao",
                32,
                244,
                536,
                70,
                theme,
                21);
            var begin = UiKit.Button(
                card,
                level.available && level.isUnlocked ? "Bắt đầu học" : level.reason,
                32,
                336,
                536,
                58,
                theme,
                () =>
                {
                    CloseModal();
                    start();
                });
            begin.interactable = level.available && level.isUnlocked;
            UiKit.Button(card, "Đóng", 32, 408, 536, 44, theme, CloseModal, theme.muted);
        }

        public void Question(PathQuestionDto item, Action<string> answer, Action abandon)
        {
            Clear("question");
            UiKit.Text(body, "Câu " + item.sequence + " / " + item.totalItems, 0, 0, 280, 46, theme, 30, null, true);
            UiKit.Text(
                body,
                "Điểm " + item.totalScore + "   ·   Chuỗi đúng " + item.streak,
                340,
                0,
                560,
                46,
                theme,
                24,
                theme.primary,
                true);
            UiKit.Button(body, "Rời bài", 1016, 0, 168, 46, theme, abandon, theme.muted);
            timerText = UiKit.Text(body, "", 0, 58, 1184, 34, theme, 22, theme.muted);
            UiKit.Panel("TimerTrack", body, 0, 98, 1184, 10, new Color32(218, 228, 233, 255), theme.rounded);
            timerFill = UiKit.Panel("Timer", body, 0, 98, 1184, 10, theme.primary, theme.rounded);
            var card = UiKit.Panel("QuestionCard", body, 0, 130, 1184, 166, Color.white, theme.rounded);
            UiKit.Scroll(card.transform, 24, 16, 1136, 134, 134, out var textContent);
            var text = UiKit.Text(textContent, item.text, 0, 0, 1110, 134, theme, 32, null, true);
            text.enableAutoSizing = false;
            float height = Mathf.Max(134, text.GetPreferredValues(item.text, 1110, 0).y);
            text.rectTransform.sizeDelta = new Vector2(1110, height);
            textContent.sizeDelta = new Vector2(1136, height);
            for (int i = 0; i < item.options.Length; i++)
            {
                var option = item.options[i];
                var button = Instantiate(answerPrefab, body);
                var r = (RectTransform)button.transform;
                r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
                r.anchoredPosition = new Vector2((i % 2) * 600, -326 - (i / 2) * 96);
                r.sizeDelta = new Vector2(584, 80);
                button.name = "Answer-" + option.id;
                button.GetComponentInChildren<TextMeshProUGUI>().text = ((char)('A' + i)) + ".  " + option.text;
                button.onClick.RemoveAllListeners();
                button.onClick.AddListener(() => answer(option.id));
            }
            UiKit.Text(
                body,
                "Chọn một đáp án. Điểm và kết quả được xác nhận sau khi trả lời.",
                0,
                524,
                1184,
                30,
                theme,
                18,
                theme.muted);
        }

        public void Timer(float seconds, float allowed)
        {
            if (!timerText)
                return;
            timerText.text = "Còn "
                + Mathf.CeilToInt(Mathf.Max(0, seconds))
                + " giây"
                + (seconds < 5 ? " — Sắp hết giờ" : "");
            timerFill.rectTransform.sizeDelta = new Vector2(1184 * Mathf.Clamp01(seconds / Mathf.Max(1, allowed)), 10);
            timerFill.color = seconds < 5 ? theme.gold : theme.primary;
        }

        public void Feedback(PathFeedbackDto feedback, Action next)
        {
            Clear("feedback");
            var card = UiKit.Panel("Feedback", body, 160, 16, 864, 520, Color.white, theme.rounded).transform;
            UiKit.Text(
                card,
                feedback.timedOut ? "Hết giờ" : feedback.correct ? "Đúng rồi!" : "Cùng tìm hiểu nhé",
                32,
                28,
                800,
                64,
                theme,
                38,
                feedback.correct ? theme.primary : theme.error,
                true);
            UiKit.Text(card, "Đáp án đúng: " + feedback.correctAnswer, 32, 114, 800, 74, theme, 29, null, true);
            UiKit.Text(card, feedback.explanation, 32, 208, 800, 120, theme, 25, theme.muted);
            UiKit.Text(
                card,
                "+"
                    + feedback.awardedScore
                    + " điểm   ·   Tốc độ +"
                    + feedback.speedBonus
                    + "   ·   Combo +"
                    + feedback.comboBonus,
                32,
                346,
                800,
                46,
                theme,
                24,
                theme.primary,
                true);
            UiKit.Button(card, "Tiếp tục  →", 32, 426, 800, 60, theme, next);
        }

        public void Results(
            ResultDto result,
            PathLevelDto best,
            PathLevelDto next,
            Action replay,
            Action back,
            Action continueNext)
        {
            Clear("result");
            var card = UiKit.Panel("Results", body, 210, 0, 764, 550, Color.white, theme.rounded).transform;
            UiKit.Text(
                card,
                result.stars > 0 ? "Hoàn thành bài học!" : "Chưa đạt — thử lại nhé",
                32,
                24,
                700,
                60,
                theme,
                36,
                null,
                true).alignment = TextAlignmentOptions.Center;
            for (int i = 0; i < 3; i++)
                UiKit.Panel(
                    "Star",
                    card,
                    252 + i * 90,
                    104,
                    72,
                    72,
                    i < result.stars ? theme.gold : new Color32(218, 225, 231, 255),
                    theme.star);
            UiKit.Text(
                card,
                result.score + " điểm",
                32,
                204,
                700,
                70,
                theme,
                52,
                theme.primary,
                true).alignment = TextAlignmentOptions.Center;
            UiKit.Text(
                card,
                result.correctUnits
                    + " / "
                    + result.totalUnits
                    + " đúng   ·   "
                    + result.accuracy.ToString("0.#")
                    + "%",
                32,
                288,
                700,
                42,
                theme,
                28).alignment = TextAlignmentOptions.Center;
            UiKit.Text(
                card,
                "Tốt nhất: "
                    + (best?.bestScore ?? result.score)
                    + " điểm  ·  "
                    + (best?.bestStars ?? result.stars)
                    + "/3 sao\n"
                    + (next != null && next.isUnlocked
                        ? "Bài tiếp theo đã mở"
                        : "Kết quả đã lưu. Bạn có thể quay lại luyện tập."),
                32,
                344,
                700,
                72,
                theme,
                22,
                theme.muted).alignment = TextAlignmentOptions.Center;
            UiKit.Button(
                card,
                result.stars > 0 ? "Tiếp tục" : "Chơi lại",
                32,
                438,
                340,
                56,
                theme,
                result.stars > 0 ? continueNext : replay);
            UiKit.Button(card, "Về lộ trình", 392, 438, 340, 56, theme, back, theme.muted);
        }

        public void History(HistoryReply history, Action back)
        {
            Clear("history");
            UiKit.Text(body, "Những bài bạn đã học", 0, 0, 900, 60, theme, 36, null, true);
            UiKit.Button(body, "Quay lại", 1016, 0, 168, 48, theme, back);
            UiKit.Scroll(body, 0, 84, 1184, 466, Mathf.Max(1, history.results.Length) * 92, out var content);
            if (history.results.Length == 0)
                UiKit.Text(content, "Bạn chưa hoàn thành bài nào.", 20, 24, 1100, 60, theme, 26);
            for (int i = 0; i < history.results.Length; i++)
            {
                var r = history.results[i];
                var card = UiKit.Panel(
                    "HistoryRow",
                    content,
                    0,
                    i * 92,
                    1160,
                    76,
                    Color.white,
                    theme.rounded).transform;
                UiKit.Text(
                    card,
                    r.score
                        + " điểm     "
                        + r.correctUnits
                        + "/"
                        + r.totalUnits
                        + " đúng     "
                        + r.accuracy.ToString("0.#")
                        + "%     "
                        + r.stars
                        + "/3 sao",
                    24,
                    16,
                    1110,
                    48,
                    theme,
                    25);
            }
        }

        private void ModalBase()
        {
            CloseModal();
            overlay.gameObject.SetActive(true);
            UiKit.Panel("Shade", overlay, 0, 0, 1280, 720, new Color(0.05f, .1f, .15f, .5f));
        }

        public void ConfirmLeave(Action leave)
        {
            ModalBase();
            var panel = UiKit.Panel("Leave", overlay, 330, 190, 620, 330, Color.white, theme.rounded).transform;
            UiKit.Text(panel, "Bạn muốn rời bài?", 28, 24, 564, 52, theme, 30, null, true);
            UiKit.Text(
                panel,
                "Lượt chơi dở sẽ không mở khóa bài tiếp theo. Thành tích đã lưu trước đó vẫn được giữ.",
                28,
                94,
                564,
                100,
                theme,
                24);
            UiKit.Button(panel, "Tiếp tục học", 28, 224, 270, 58, theme, CloseModal);
            UiKit.Button(panel, "Rời bài", 322, 224, 270, 58, theme, () =>
            {
                CloseModal();
                leave();
            }, theme.muted);
        }

        public void CloseModal()
        {
            if (!overlay)
                return;
            foreach (Transform child in overlay.Cast<Transform>().ToArray())
            {
                child.gameObject.SetActive(false);
                DestroyImmediate(child.gameObject);
            }
            overlay.gameObject.SetActive(false);
        }

        public void Error(string message, Action retry, Action login)
        {
            ModalBase();
            var panel = UiKit.Panel("Error", overlay, 330, 190, 620, 330, Color.white, theme.rounded).transform;
            UiKit.Text(panel, "Cần kiểm tra kết nối", 28, 24, 564, 52, theme, 30, theme.error, true);
            UiKit.Text(panel, message, 28, 94, 564, 100, theme, 24);
            UiKit.Button(panel, "Thử lại", 28, 224, 270, 58, theme, () =>
            {
                CloseModal();
                retry?.Invoke();
            });
            UiKit.Button(panel, "Về đăng nhập", 322, 224, 270, 58, theme, () =>
            {
                CloseModal();
                login();
            }, theme.muted);
        }
    }
}
