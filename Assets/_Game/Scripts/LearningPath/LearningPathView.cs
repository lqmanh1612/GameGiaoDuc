using System;
using System.Linq;
using GameGiaoDuc.Slice;
using GameGiaoDuc.Practice;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class LearningPathView : MonoBehaviour
    {
        public LearningTheme theme;
        public Button nodePrefab, answerPrefab;
        public LearningUiCatalog ui;
        public LessonAudio lessonAudio;
        private UiShell shell;
        private LearningSceneScreens sceneScreens;
        private UiScreen current, modal;
        private CanvasGroup group;
        private Action accountAction;
        public string Screen { get; private set; }

        public float ScrollPosition => current && current.scrolls.Length > 0
            ? current.scrolls[0].verticalNormalizedPosition
            : 1;

        public void Initialize()
        {
            if (!ui)
                throw new InvalidOperationException(
                    "Assign LearningUiCatalog. Use Convert UI To Prefabs once in Editor.");
            shell = GetComponentInChildren<UiShell>(true);
            if (!shell)
                throw new InvalidOperationException("Missing authored Canvas in scene.");
            sceneScreens = GetComponent<LearningSceneScreens>();
            if (!sceneScreens)
                throw new InvalidOperationException("Missing LearningSceneScreens. Run Hierarchy authoring setup.");
            foreach (Transform child in shell.body)
                child.gameObject.SetActive(false);
            foreach (Transform child in shell.overlay)
                child.gameObject.SetActive(false);
            shell.overlay.gameObject.SetActive(false);
            group = shell.body.GetComponent<CanvasGroup>();
            if (!group)
                group = shell.body.gameObject.AddComponent<CanvasGroup>();
            Action motion = () =>
            {
                if (GameSettingsPanel.Instance)
                    GameSettingsPanel.Instance.Open();
            };
            shell.motion.onClick.RemoveAllListeners();
            shell.motion.onClick.AddListener(() => motion());
            RefreshMotionLabel();
        }

        private void RefreshMotionLabel()
        {
            shell.motion.GetComponentInChildren<TextMeshProUGUI>().text = "Cài đặt";
        }

        public void Busy(bool value)
        {
            group.interactable = !value;
            if (modal)
            {
                foreach (var b in modal.buttons)
                    b.interactable = !value;
            }
            shell.status.text = value ? "Đang tải…" : "";
        }

        public void SetHomeAction(Action action)
        {
            shell.home.onClick.RemoveAllListeners();
            shell.home.onClick.AddListener(() => action());
        }

        public void SetAccountAction(Action action)
        {
            accountAction = action;
            if (!shell.account)
                return;
            shell.account.onClick.RemoveAllListeners();
            if (action != null)
                shell.account.onClick.AddListener(() => action());
            shell.account.gameObject.SetActive(
                action != null && (Screen == "topics" || Screen == "classrooms" || Screen == "history"));
        }

        public void Home(
            string name,
            Action curriculum,
            Action classrooms,
            Action history,
            Action logout,
            Action settings)
        {
            var s = Show("home", ui.home);
            s.Text(0, name);
            s.Click(0, curriculum);
            s.Click(1, classrooms);
            s.Click(2, history);
            s.Click(3, logout);
            s.Click(4, settings);
        }

        private UiScreen Show(string screen, UiScreen prefab)
        {
            CloseModal();
            if (current)
                current.gameObject.SetActive(false);
            Screen = screen;
            if (shell.home)
                shell.home.gameObject.SetActive(
                    screen != "login"
                        && screen != "home"
                        && screen != "splash"
                        && screen != "question"
                        && screen != "board"
                        && screen != "feedback"
                        && screen != "milestone"
                        && !screen.StartsWith("practice-")
                        && screen != "student-entry"
                        && screen != "student-register"
                        && screen != "student-forgot"
                        && screen != "student-reset"
                        && screen != "student-verify");
            if (shell.account)
                shell.account.gameObject.SetActive(
                    accountAction != null
                        && (screen == "topics"
                            || screen == "classrooms"
                            || screen == "history"
                            || screen.StartsWith("student-") && screen != "student-account"));
            current = sceneScreens.Get(screen, prefab);
            current.ClearRuntime();
            current.gameObject.SetActive(true);
            return current;
        }

        private UiScreen Modal(UiScreen prefab)
        {
            CloseModal();
            shell.overlay.gameObject.SetActive(true);
            modal = sceneScreens.Get("modal", prefab);
            modal.ClearRuntime();
            modal.gameObject.SetActive(true);
            return modal;
        }

        public void CloseModal()
        {
            if (modal)
            {
                modal.gameObject.SetActive(false);
                modal = null;
            }
            if (shell)
                shell.overlay.gameObject.SetActive(false);
        }

        public void Splash()
        {
            Show("splash", ui.splash);
        }

        public UiScreen Student(string key, UiScreen template) => Show(key, template);

        public void HideForArcade(bool hidden)
        {
            shell.GetComponent<Canvas>().enabled = !hidden;
        }

        public void Login(
            string url,
            Action<string, string, string> submit,
            Action registerAction = null,
            Action recoveryAction = null,
            Action entryAction = null)
        {
            var s = Show("login", ui.login);
            s.inputs[0].text = "";
            s.inputs[1].text = "";
            s.inputs[2].text = url;
            var links = s.GetComponent<LoginPortalLinks>();
            if (links)
            {
                links.Initialize(url);
                links.accountHelp.text = "Chưa có tài khoản?";
                var extras = s.GetComponent<StudentLoginExtras>();
                if (extras)
                {
                    extras.Initialize(url);
                    if (recoveryAction != null)
                    {
                        extras.recovery.onClick.RemoveAllListeners();
                        extras.recovery.onClick.AddListener(() => recoveryAction());
                    }
                    if (entryAction != null)
                    {
                        extras.back.onClick.RemoveAllListeners();
                        extras.back.onClick.AddListener(() => entryAction());
                    }
                }
                foreach (var text in s.GetComponentsInChildren<TextMeshProUGUI>(true))
                {
                    if (text.text == "Dùng tài khoản học sinh do Admin cấp.")
                        text.text = "Đăng nhập để học theo giáo trình hoặc vào lớp.";
                    if (text.text.StartsWith("Liên hệ Admin của đơn vị")
                        || text.text.StartsWith("Tạo tài khoản học sinh trong trình duyệt"))
                        text.text = "Tạo tài khoản học sinh để bắt đầu hành trình.";
                }
                var register = s.GetComponent<LearningSceneControls>().register;
                register.onClick.RemoveAllListeners();
                if (registerAction != null)
                    register.onClick.AddListener(() => registerAction());
                else
                    register.onClick.AddListener(links.RegisterStudent);
            }
            else
                s.inputs[2].gameObject.SetActive(Application.platform != RuntimePlatform.WebGLPlayer);
            s.Click(0, () =>
            {
                string password = s.inputs[1].text;
                s.inputs[1].text = "";
                submit(s.inputs[0].text, password, s.inputs[2].text);
            });
        }

        public void Topics(
            TopicsDto data,
            Action<TopicDto> choose,
            Action history,
            Action logout,
            Action switchSection = null,
            string heading = null,
            string switchLabel = "Lớp của tôi")
        {
            var s = Show("topics", ui.topics);
            s.Click(0, history);
            s.Click(1, logout);
            s.emptyState.SetActive(data.topics.Length == 0);
            if (heading != null)
            {
                s.Text(0, heading);
            }
            var toggle = s.GetComponent<LearningSceneControls>().switchSection;
            toggle.gameObject.SetActive(switchSection != null);
            toggle.GetComponentInChildren<TextMeshProUGUI>(true).text = switchLabel;
            toggle.onClick.RemoveAllListeners();
            if (switchSection != null)
                toggle.onClick.AddListener(() => switchSection());
            foreach (var topic in data.topics)
            {
                var row = Spawn(ui.topicCard, s.content, s);
                row.Text(0, topic.title);
                row.Click(0, () => choose(topic));
                if (!string.IsNullOrEmpty(topic.practiceUrl))
                    row.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = "Chọn bộ và minigame  →";
            }
            LayoutRebuilder.ForceRebuildLayoutImmediate(s.content);
        }

        public void Classrooms(
            ClassroomsDto data,
            Action<ClassroomDto> choose,
            Action<string> join,
            Action curriculum,
            Action history,
            Action logout,
            string error)
        {
            var s = Show("classrooms", ui.topics);
            s.Text(0, "Lớp của tôi");
            s.Click(0, history);
            s.Click(1, logout);
            var controls = s.GetComponent<LearningSceneControls>();
            controls.switchSection.onClick.RemoveAllListeners();
            controls.switchSection.onClick.AddListener(() => curriculum());
            var code = controls.joinCode;
            code.text = "";
            code.onValueChanged.RemoveAllListeners();
            code.onSubmit.RemoveAllListeners();
            var submit = controls.join;
            submit.onClick.RemoveAllListeners();
            submit.onClick.AddListener(() => join(code.text));
            submit.interactable = false;
            code.onValueChanged.AddListener(value => submit.interactable = value.Trim().Length == 10);
            code.onSubmit.AddListener(value =>
            {
                if (submit.interactable)
                    join(value);
            });
            controls.joinHint.text = error ?? "Mã lớp do giáo viên chia sẻ.";
            controls.joinHint.color = error == null ? theme.muted : new Color(.65f, .12f, .18f);
            s.emptyState.SetActive(data.classrooms.Length == 0);
            foreach (var classroom in data.classrooms)
            {
                var row = Spawn(ui.topicCard, s.content, s);
                row.Text(0, classroom.name);
                row.Click(0, () => choose(classroom));
                row.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = "Mở lớp  →";
            }
            LayoutRebuilder.ForceRebuildLayoutImmediate(s.content);
        }

        public void Path(
            PathDto data,
            float position,
            Action<PathLevelDto> select,
            Action back,
            Action history,
            Action logout,
            Action classrooms = null,
            Action settings = null)
        {
            var s = Show("path", ui.path);
            s.Text(1, data.topic.title);
            s.Text(2, data.completedLevels + " / " + data.totalLevels + " bài đã hoàn thành");
            s.progress.fillAmount = data.totalLevels == 0 ? 0 : (float)data.completedLevels / data.totalLevels;
            s.Click(0, back);
            s.Click(1, history);
            s.Click(2, logout);
            s.emptyState.SetActive(data.units.Length == 0);
            var playful = s.GetComponent<JoyfulPathScreen>();
            if (playful)
                playful.Bind(classrooms, settings);
            float y = 0;
            foreach (var unit in data.units)
            {
                var header = Spawn(ui.unitHeader, s.content, s);
                Place(header, 0, y);
                header.Text(0, "CHƯƠNG " + unit.order + "   /   " + unit.title);
                y += Height(header);
                if (unit.levels.Length == 0)
                {
                    var empty = Spawn(s.emptyState, s.content, s);
                    empty.SetActive(true);
                    var r = (RectTransform)empty.transform;
                    r.anchoredPosition = new Vector2(24, -y);
                    y += r.rect.height;
                }
                if (playful)
                    y += playful.afterHeader;
                float nodeTop = y;
                Vector2? previous = null;
                for (int i = 0; i < unit.levels.Length; i++)
                {
                    var level = unit.levels[i];
                    var row = Spawn(ui.levelNode, s.content, s);
                    if (playful)
                    {
                        var point = playful.Position(i, nodeTop);
                        Place(row, point.x, point.y);
                        var center = point + new Vector2(80, 58);
                        if (previous.HasValue)
                            playful.Connect(s, previous.Value, center);
                        previous = center;
                    }
                    else
                    {
                        Place(row, i % 2 == 0 ? ui.nodeLeft : ui.nodeRight, y);
                        y += Height(row);
                    }
                    row.buttons[0].image.color = !level.available
                        ? theme.disabled
                        : level.completed ? theme.gold : level.isUnlocked ? theme.primary : theme.disabled;
                    row.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = level.isUnlocked
                        ? (i + 1).ToString()
                        : "";
                    row.Text(0, level.title);
                    row.Text(
                        1,
                        !level.available
                            ? "Chưa hỗ trợ"
                            : level.completed
                                ? level.bestStars + " / 3 sao"
                                : level.isUnlocked ? "Sẵn sàng học" : "Hoàn thành bài trước");
                    row.emptyState.SetActive(!level.isUnlocked);
                    row.progress.gameObject.SetActive(level.available && level.isUnlocked && !level.completed);
                    row.Click(0, () => select(level));
                    var decoration = row.GetComponent<JoyfulLevelNode>();
                    if (decoration)
                        decoration.Bind(level, theme);
                }
                if (playful)
                    y = nodeTop
                        + Mathf.CeilToInt((float)unit.levels.Length / playful.nodeOffsets.Length) * playful.groupHeight;
            }
            s.content.SetSizeWithCurrentAnchors(
                RectTransform.Axis.Vertical,
                Mathf.Max(y + 20, s.scrolls[0].viewport.rect.height));
            Canvas.ForceUpdateCanvases();
            s.scrolls[0].verticalNormalizedPosition = position;
        }

        private T Spawn<T>(T template, Transform parent, UiScreen owner) where T : Component
        {
            var instance = Instantiate(template, parent);
            owner.Track(instance.gameObject);
            return instance;
        }

        private GameObject Spawn(GameObject template, Transform parent, UiScreen owner)
        {
            var instance = Instantiate(template, parent);
            owner.Track(instance);
            return instance;
        }

        private static void Place(UiScreen s, float x, float y)
        {
            ((RectTransform)s.transform).anchoredPosition = new Vector2(x, -y);
        }

        private static float Height(UiScreen s) => ((RectTransform)s.transform).rect.height;

        public void Detail(PathLevelDto level, Action start)
        {
            var s = Modal(ui.detail);
            s.Text(0, level.title);
            s.Text(1, level.description);
            var mode = level.gameMode == "CLASSIC_QUIZ"
                ? "Classic Quiz"
                : level.gameMode == "TRUE_FALSE"
                    ? "Đúng / Sai"
                    : level.gameMode == "MATCHING_PAIRS" ? "Ghép cặp" : "Mode chưa hỗ trợ";
            s.Text(
                2,
                mode
                    + "  ·  "
                    + level.count
                    + (level.gameMode == "MATCHING_PAIRS" ? " bảng  ·  " : " câu  ·  ")
                    + level.seconds
                    + (level.gameMode == "MATCHING_PAIRS" ? " giây/bảng" : " giây/câu")
                    + "\nMục tiêu: "
                    + level.passPercent
                    + "% đúng   |   Tốt nhất: "
                    + level.bestStars
                    + "/3 sao");
            s.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = level.available && level.isUnlocked
                ? "Bắt đầu học"
                : level.reason;
            s.buttons[0].interactable = level.available && level.isUnlocked;
            s.Click(0, () =>
            {
                CloseModal();
                start();
            });
            s.Click(1, CloseModal);
        }

        public void Question(PathQuestionDto item, Action<string> answer, Action abandon, bool trueFalse = false)
        {
            var s = Show("question", trueFalse ? ui.trueFalse : ui.question);
            s.Text(0, (trueFalse ? "Đúng / Sai — " : "Câu ") + item.sequence + " / " + item.totalItems);
            s.Text(1, "Điểm " + item.totalScore + "   ·   Chuỗi đúng " + item.streak);
            s.Click(0, abandon);
            s.Text(3, item.text);
            var text = s.texts[3];
            float h = Mathf.Max(
                s.scrolls[0].viewport.rect.height,
                text.GetPreferredValues(item.text, text.rectTransform.rect.width, 0).y);
            text.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, h);
            s.scrolls[0].content.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, h);
            for (int i = 0; i < item.options.Length; i++)
            {
                var option = item.options[i];
                var b = Spawn(answerPrefab, s.content, s);
                b.GetComponentInChildren<TextMeshProUGUI>().text = (trueFalse ? "" : ((char)('A' + i)) + ".  ")
                    + option.text;
                b.onClick.RemoveAllListeners();
                b.onClick.AddListener(() => answer(option.id));
            }
            Timer(item.allowedSeconds, item.allowedSeconds);
            s.GetComponent<LessonVisuals>()?.Question(item);
        }

        public void Board(PathQuestionDto item, Action<MatchingPairDto[]> submit, Action abandon)
        {
            var s = Show("board", ui.matching);
            s.Text(0, "Bảng " + item.sequence + " / " + item.totalItems);
            s.Text(1, "Điểm " + item.totalScore + "   ·   Chuỗi bảng hoàn hảo " + item.streak);
            s.Click(0, abandon);
            s.GetComponent<MatchingBoardView>().Initialize(item, submit);
            Timer(item.allowedSeconds, item.allowedSeconds);
            s.GetComponent<LessonVisuals>()?.Question(item);
        }

        public MatchingPairDto[] BoardPairs() => current.GetComponent<MatchingBoardView>().GetPairs();

        public void PracticeQuestion(PathQuestionDto item, Action<string> answer, Action back, bool tf)
        {
            Question(item, answer, back, tf);
            Screen = "practice-question";
            current.Text(1, "Luyện tập · không cộng điểm giáo trình");
            current.Text(2, "Không giới hạn thời gian");
            current.timerFill.gameObject.SetActive(false);
        }

        public void PracticeBoard(PathQuestionDto item, Action<MatchingPairDto[]> submit, Action back)
        {
            Board(item, submit, back);
            Screen = "practice-board";
            current.Text(1, "Luyện tập · ghép đủ bảng rồi nộp");
            current.Text(2, "Không giới hạn thời gian");
            current.timerFill.gameObject.SetActive(false);
        }

        public void PracticeFeedback(StudentPracticeFeedback f, PathQuestionDto item, bool matching, Action next)
        {
            var feedback = new PathFeedbackDto
            {
                correct = f.correct,
                correctAnswer = item.options?.FirstOrDefault(o => o.id == f.correctOptionId)?.text,
                explanation = f.explanation,
                correctPairs = f.correctCount,
                totalPairs = f.total,
                correctMappings = f.correctPairs
            };
            if (matching)
                BoardFeedback(feedback, item, next);
            else
                Feedback(feedback, next);
            Screen = "practice-feedback";
            current.GetComponent<LessonVisuals>()?.Practice(f.correctCount, f.total);
        }

        public void LockBoard() => current.GetComponent<MatchingBoardView>().Lock();

        public void SelectBoardPair(string left, string right)
        {
            var board = current.GetComponent<MatchingBoardView>();
            board.SelectLeft(left);
            board.SelectRight(right);
        }

        public void BoardFeedback(PathFeedbackDto f, PathQuestionDto item, Action next)
        {
            var s = Show("feedback", ui.matchingFeedback);
            s.Text(0, f.timedOut ? "Đã hết giờ" : f.correct ? "Hoàn thành bảng!" : "Cùng luyện tập thêm");
            s.Text(
                1,
                f.correctPairs
                    + " / "
                    + f.totalPairs
                    + " cặp đúng · "
                    + (100f * f.correctPairs / Mathf.Max(1, f.totalPairs)).ToString("0.#")
                    + "%");
            var rows = item.left.Select(l =>
            {
                var pair = f.correctMappings.FirstOrDefault(p => p.leftId == l.id);
                var right = item.right.FirstOrDefault(r => r.id == pair?.rightId);
                return l.text + " ↔ " + right?.text;
            });
            s.Text(
                2,
                string.Join("\n", rows)
                    + "\n\n"
                    + f.explanation
                    + (f.timedOut && !f.acceptedWithinGrace
                        ? "\nBảng đến sau thời hạn nhận dữ liệu nên được tính 0 điểm."
                        : ""));
            var height = Mathf.Max(
                s.scrolls[0].viewport.rect.height,
                s.texts[2].GetPreferredValues(s.texts[2].text, s.texts[2].rectTransform.rect.width, 0).y);
            s.texts[2].rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, height);
            s.scrolls[0].content.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, height);
            s.Text(
                3,
                "+" + f.awardedScore + " điểm · Tốc độ +" + f.speedBonus + "/cặp · Combo +" + f.comboBonus + "/cặp");
            s.Click(0, next);
            s.GetComponent<LessonVisuals>()?.Feedback(f);
        }

        public void Timer(float seconds, float allowed)
        {
            if ((Screen != "question" && Screen != "board") || !current)
                return;
            current.timerFill.gameObject.SetActive(true);
            current.Text(
                2,
                "Còn " + Mathf.CeilToInt(Mathf.Max(0, seconds)) + " giây" + (seconds < 5 ? " — Sắp hết giờ" : ""));
            current.timerFill.fillAmount = Mathf.Clamp01(seconds / Mathf.Max(1, allowed));
            current.timerFill.color = seconds < 5 ? theme.gold : theme.primary;
        }

        public void Milestone(LessonMilestone milestone, int completed, int total, bool matching, Action next)
        {
            var s = Show("milestone", ui.milestone);
            s.GetComponent<LessonMilestoneScreen>().Bind(milestone, completed, total, matching);
            s.Click(0, next);
        }

        public void Feedback(PathFeedbackDto f, Action next)
        {
            var s = Show("feedback", ui.feedback);
            s.Text(0, f.timedOut ? "Hết giờ" : f.correct ? "Đúng rồi!" : "Cùng tìm hiểu nhé");
            s.texts[0].color = f.correct ? theme.primary : theme.error;
            s.Text(1, "Đáp án đúng: " + f.correctAnswer);
            s.Text(2, f.explanation);
            s.Text(3, "+" + f.awardedScore + " điểm   ·   Tốc độ +" + f.speedBonus + "   ·   Combo +" + f.comboBonus);
            s.Click(0, next);
            s.GetComponent<LessonVisuals>()?.Feedback(f);
        }

        public void Results(
            ResultDto r,
            PathLevelDto best,
            PathLevelDto next,
            Action replay,
            Action back,
            Action continueNext,
            bool matching = false,
            bool canReplay = true)
        {
            var s = Show("result", ui.result);
            s.Text(0, r.stars > 0 ? "Hoàn thành bài học!" : "Chưa đạt — thử lại nhé");
            for (int i = 0; i < 3; i++)
                s.stars[i].color = i < r.stars ? theme.gold : new Color32(218, 225, 231, 255);
            s.Text(1, r.score + " điểm");
            s.Text(
                2,
                r.correctUnits
                    + " / "
                    + r.totalUnits
                    + (matching ? " cặp đúng" : " đúng")
                    + (s.GetComponent<LessonVisuals>() ? "" : "   ·   " + r.accuracy.ToString("0.#") + "%"));
            s.Text(
                3,
                "Tốt nhất: "
                    + Math.Max(best?.bestScore ?? 0, r.score)
                    + " điểm  ·  "
                    + Math.Max(best?.bestStars ?? 0, r.stars)
                    + "/3 sao\n"
                    + (!canReplay
                        ? "Kết quả đã lưu. Quyền vào bài của lớp đã thay đổi."
                        : next != null && next.isUnlocked
                            ? "Bài tiếp theo đã mở"
                            : "Kết quả đã lưu. Bạn có thể quay lại luyện tập."));
            bool hasNext = next != null && next.isUnlocked && next.available;
            s.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = !canReplay
                ? "Về lớp của tôi"
                : r.stars <= 0 ? "Chơi lại" : hasNext ? "Học bài " + next.order : "Chơi lại";
            s.Click(0, !canReplay ? back : r.stars > 0 && hasNext ? continueNext : replay);
            s.Click(1, back);
            s.buttons[1].gameObject.SetActive(canReplay);
            s.GetComponent<LessonVisuals>()?.Result(r);
        }

        public void History(HistoryReply history, Action back)
        {
            var s = Show("history", ui.history);
            s.Click(0, back);
            s.emptyState.SetActive(history.results.Length == 0);
            foreach (var r in history.results)
            {
                var row = Spawn(ui.historyRow, s.content, s);
                row.Text(
                    0,
                    r.score
                        + " điểm     "
                        + r.correctUnits
                        + "/"
                        + r.totalUnits
                        + " đúng     "
                        + r.accuracy.ToString("0.#")
                        + "%     "
                        + r.stars
                        + "/3 sao");
            }
            LayoutRebuilder.ForceRebuildLayoutImmediate(s.content);
        }

        public void ConfirmLeave(Action leave)
        {
            var s = Modal(ui.leave);
            s.Click(0, CloseModal);
            s.Click(1, () =>
            {
                CloseModal();
                leave();
            });
        }

        public void Error(string message, Action retry, Action login, string title = null)
        {
            var s = Modal(ui.error);
            s.Text(0, title ?? "Cần kiểm tra kết nối");
            s.Text(1, message);
            s.Click(0, () =>
            {
                CloseModal();
                retry?.Invoke();
            });
            s.Click(1, () =>
            {
                CloseModal();
                login();
            });
        }
    }
}
