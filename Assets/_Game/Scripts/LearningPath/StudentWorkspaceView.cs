using System;
using System.Linq;
using GameGiaoDuc.Practice;
using GameGiaoDuc.Slice;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    // All persistent elements are authored in the scene and prefab assets.
    // Only API-driven cards are instantiated from the serialized card template.
    public sealed class StudentWorkspaceView : MonoBehaviour
    {
        public LearningPathView learning;
        public UiScreen entry,
            classes,
            sets,
            chooser,
            history,
            results,
            review,
            register,
            account,
            recovery,
            emailVerify,
            passwordReset;
        public StudentCardView cardPrefab;
        public Button[] familyButtons, classicButtons;
        public Image[] familyBorders;
        public GameObject classicOptions;
        public GameObject defenseRoot, brawlRoot;
        private UiScreen form;
        public static readonly Color Teal = new Color32(8, 125, 122, 255);

        public UiScreen Open(string key, UiScreen template)
        {
            ClearSecrets();
            form = learning.Student(key, template);
            return form;
        }

        public void ClearSecrets()
        {
            if (!form || form.inputs == null)
                return;
            foreach (var input in form.inputs)
                if (input
                    && (input.contentType == TMP_InputField.ContentType.Password
                        || input.name.Contains("link", StringComparison.OrdinalIgnoreCase)))
                    input.text = "";
        }

        public void Notice(UiScreen screen, string message, bool error = false)
        {
            screen.texts[2].text = message;
            screen.texts[2].color = error ? learning.theme.error : Teal;
        }

        public void Entry(Action login, Action registration, Action teacher, Action admin)
        {
            var s = Open("student-entry", entry);
            s.Click(0, login);
            s.Click(1, registration);
            s.Click(2, teacher);
            s.Click(3, admin);
        }

        void ListSize(UiScreen s, int count, float rowHeight = 190)
        {
            s.content.SetSizeWithCurrentAnchors(
                RectTransform.Axis.Vertical,
                Mathf.Max(220, Mathf.Ceil(count / 3f) * rowHeight));
            var outer = s.scrolls[0].content;
            outer.SetSizeWithCurrentAnchors(
                RectTransform.Axis.Vertical,
                Mathf.Max(
                    s.scrolls[0].viewport.rect.height,
                    -s.content.anchoredPosition.y + s.content.rect.height + 32));
            LayoutRebuilder.ForceRebuildLayoutImmediate(s.content);
            s.scrolls[0].verticalNormalizedPosition = 1;
        }

        StudentCardView Card(UiScreen s)
        {
            var c = Instantiate(cardPrefab, s.content);
            s.Track(c.gameObject);
            c.gameObject.SetActive(true);
            return c;
        }

        public void Classes(
            ClassroomsDto data,
            Action<ClassroomDto> choose,
            Action<string> join,
            Action curriculum,
            Action past,
            Action logout,
            string message = null)
        {
            var s = Open("student-classes", classes);
            s.Click(0, curriculum);
            s.Click(1, past);
            s.Click(2, logout);
            s.inputs[0].text = "";
            s.inputs[0].onValueChanged.RemoveAllListeners();
            s.Click(3, () => join(s.inputs[0].text));
            s.buttons[3].interactable = false;
            s.inputs[0].onValueChanged.AddListener(v => s.buttons[3].interactable = v.Trim().Length == 10);
            Notice(s, message ?? "Nhập mã một lần. Lớp sẽ được giữ cho những lần học sau.", message != null);
            foreach (var c in data.classrooms)
                Card(s).Bind(c.name, "Bộ câu hỏi do giáo viên chia sẻ", "LỚP CỦA BẠN", "Mở lớp →", () => choose(c));
            s.emptyState.SetActive(data.classrooms.Length == 0);
            ListSize(s, data.classrooms.Length);
        }

        public void Sets(string name, StudentSetsReply data, Action<StudentSet> choose, Action back)
        {
            var s = Open("student-sets", sets);
            s.Text(0, name);
            s.Text(1, "Chọn bộ câu hỏi để luyện tập theo cách bạn thích.");
            s.Click(0, back);
            foreach (var set in data.quizSets)
                Card(s).Bind(
                    set.title,
                    set.teacher
                        + "\n"
                        + set.counts.MULTIPLE_CHOICE
                        + " trắc nghiệm · "
                        + set.counts.TRUE_FALSE
                        + " đúng/sai · "
                        + set.counts.MATCHING
                        + " bảng ghép",
                    "BỘ ĐÃ CHIA SẺ",
                    "Chọn bộ →",
                    () => choose(set));
            s.emptyState.SetActive(data.quizSets.Length == 0);
            ListSize(s, data.quizSets.Length);
        }

        public void Games(
            StudentSet set,
            StudentModeRules rules,
            string mode,
            Action<string> select,
            Action play,
            Action back)
        {
            var s = Open("student-games", chooser);
            s.Text(1, "Bộ câu hỏi: " + set.title);
            s.Click(0, back);
            s.Click(1, play);
            string[] families = { "CLASSIC", "KNOWLEDGE_DEFENSE", "MONSTER_BRAWL" };
            for (int i = 0; i < 3; i++)
            {
                var chosen = families[i];
                familyButtons[i].onClick.RemoveAllListeners();
                familyButtons[i].onClick.AddListener(() => select(chosen));
                familyBorders[i].color = (i == 0 ? StudentPracticeRules.Quiz(mode) : mode == chosen)
                    ? Teal
                    : new Color32(220, 235, 229, 255);
            }
            classicOptions.SetActive(StudentPracticeRules.Quiz(mode));
            for (int i = 0; i < 3; i++)
            {
                var chosen = StudentPracticeRules.Modes[i];
                classicButtons[i].onClick.RemoveAllListeners();
                classicButtons[i].onClick.AddListener(() => select(chosen));
                classicButtons[i].image.color = mode == chosen ? new Color32(224, 245, 237, 255) : Color.white;
            }
            var rule = rules.Get(mode);
            bool allowed = StudentPracticeRules.CanPlay(set, rule);
            s.Text(3, StudentPracticeRules.Label(mode));
            s.Text(
                4,
                rule == null
                    ? "Chế độ chưa được máy chủ hỗ trợ."
                    : allowed
                        ? (rule.repeat
                            ? "Xáo và lặp " + set.counts.For(rule.type) + " câu để có " + rule.count + " lượt hỏi."
                            : rule.count
                                + (mode == "MATCHING_PAIRS" ? " bảng ghép cặp" : " câu hỏi")
                                + " · Luyện tập không giới hạn thời gian.")
                        : "Bộ hiện có "
                            + set.counts.For(rule.type)
                            + " / "
                            + (rule.repeat ? 1 : rule.count)
                            + " mục phù hợp. Hãy chọn dạng khác.");
            s.buttons[1].interactable = allowed;
            s.buttons[1].GetComponentInChildren<TextMeshProUGUI>().text = "Chơi " + StudentPracticeRules.Label(mode);
        }

        public UiScreen Form(UiScreen template, string key, Action submit, Action back)
        {
            var s = Open(key, template);
            foreach (var input in s.inputs)
            {
                input.text = "";
                input.interactable = true;
            }
            s.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = template.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text;
            s.Click(0, submit);
            s.Click(1, back);
            Notice(s, "");
            return s;
        }

        public UiScreen Profile(
            StudentAccount user,
            Action name,
            Action password,
            Action email,
            Action verify,
            Action back,
            Action logout,
            string notice = null)
        {
            var s = Open("student-account", account);
            foreach (var f in s.inputs)
                f.text = "";
            s.inputs[0].text = user.displayName;
            s.Text(1, user.username + " · Học sinh");
            s.Text(
                3,
                string.IsNullOrEmpty(user.verifiedEmail)
                    ? "Chưa có email đã xác minh. Bạn chưa thể tự khôi phục nếu quên mật khẩu."
                    : "Email đã xác minh: " + user.verifiedEmail);
            s.Click(0, name);
            s.Click(1, password);
            s.Click(2, email);
            s.Click(3, verify);
            s.Click(4, back);
            s.Click(5, logout);
            Notice(s, notice ?? "");
            return s;
        }

        public void History(
            StudentPracticeHistory data,
            Action<StudentPracticeSummary> choose,
            Action official,
            Action back,
            Action more,
            bool previous)
        {
            var s = Open("student-history", history);
            s.Text(0, "Lịch sử luyện tập");
            s.Text(1, "Đáp án đã gửi được lưu riêng với điểm và sao giáo trình.");
            s.Click(0, official);
            s.Click(1, back);
            s.Click(2, more);
            s.buttons[2].gameObject.SetActive(data.offset + data.limit < data.total || previous);
            s.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = "Giáo trình";
            s.buttons[2].GetComponentInChildren<TextMeshProUGUI>().text = data.offset + data.limit < data.total
                ? "Trang tiếp →"
                : "Về trang đầu";
            foreach (var row in data.runs)
                Card(s).Bind(
                    row.title,
                    StudentPracticeRules.Label(row.mode)
                        + " · "
                        + row.answeredPrompts
                        + "/"
                        + row.totalPrompts
                        + " lượt hỏi\n"
                        + (row.totalUnits > 0 ? row.accuracy.ToString("0.#") + "% đúng" : "Chưa nộp đáp án"),
                    StudentPracticeRules.Status(row.status),
                    row.status == "ACTIVE" && StudentPracticeRules.Quiz(row.mode)
                        ? "Tiếp tục / xem kết quả"
                        : "Xem kết quả",
                    () => choose(row));
            s.emptyState.SetActive(data.runs.Length == 0);
            ListSize(s, data.runs.Length);
        }

        public void OfficialHistory(HistoryReply data, Action practice, Action back)
        {
            var s = Open("student-history", history);
            s.Text(0, "Lịch sử giáo trình");
            s.Text(1, "Kết quả bài học do máy chủ xác nhận.");
            s.Click(0, practice);
            s.buttons[0].GetComponentInChildren<TextMeshProUGUI>().text = "Luyện tập";
            s.Click(1, back);
            s.buttons[2].gameObject.SetActive(false);
            foreach (var row in data.results)
                Card(s).Bind(
                    "Bài học đã hoàn thành",
                    row.score
                        + " điểm · "
                        + row.accuracy.ToString("0.#")
                        + "% đúng\n"
                        + row.correctUnits
                        + "/"
                        + row.totalUnits
                        + " đơn vị đúng",
                    row.stars + " / 3 sao",
                    "Về giáo trình",
                    back);
            s.emptyState.SetActive(data.results.Length == 0);
            ListSize(s, data.results.Length);
        }

        public void Results(StudentPracticeRun run, Action replay, Action back, Action wrong, Action resume)
        {
            var s = Open("student-practice-results", results);
            int total = StudentPracticeRules.Total(run), correct = StudentPracticeRules.Correct(run);
            s.Text(0, run.status == "ANSWERED" ? "Hoàn thành lượt luyện tập!" : "Kết quả đã lưu");
            s.Text(1, run.title);
            s.Text(3, total > 0 ? (100f * correct / total).ToString("0.#") + "%" : "—");
            s.Text(4, correct + " / " + total);
            s.Text(5, (run.feedback?.Length ?? 0) + " / " + run.questions.Length);
            int wrongCount = (run.feedback ?? Array.Empty<StudentPracticeFeedback>()).Count(f => !f.correct);
            s.Text(
                2,
                wrongCount > 0
                    ? "Bạn có "
                        + wrongCount
                        + " "
                        + (run.mode == "MATCHING_PAIRS" ? "bảng còn cặp sai" : "câu cần ôn")
                        + ". Cùng xem lại lời giải nhé!"
                    : total > 0
                        ? "Bạn đã trả lời đúng tất cả phần đã nộp. Tiếp tục khám phá nhé!"
                        : "Bạn chưa nộp đáp án. Hãy tiếp tục hoặc bắt đầu lượt mới.");
            s.Click(0, wrong);
            s.buttons[0].interactable = wrongCount > 0;
            s.Click(1, replay);
            s.Click(2, back);
            s.Click(3, resume);
            s.buttons[3].gameObject.SetActive(StudentPracticeRules.CanResume(run));
            s.Text(
                6,
                StudentPracticeRules.Status(run.status)
                    + (StudentPracticeRules.Quiz(run.mode)
                        ? ""
                        : " · Trạng thái trận không được khôi phục. Đã trả lời đủ không đồng nghĩa thắng trò chơi."));
            s.GetComponentInChildren<OwlCompanion>().Show(
                total > 0 && correct == total ? OwlCompanion.Mood.Correct : OwlCompanion.Mood.Encourage);
        }

        public void Review(StudentPracticeRun run, Action back)
        {
            var s = Open("student-review", review);
            s.Text(1, run.title + " · Chỉ đọc phản hồi đã chấm");
            s.Click(0, back);
            var feedback = run.feedback ?? Array.Empty<StudentPracticeFeedback>();
            var wrong = Enumerable.Range(0, feedback.Length).Where(i => !feedback[i].correct).ToArray();
            int page = 0;
            void Render()
            {
                s.buttons[1].interactable = page > 0;
                s.buttons[2].interactable = page + 1 < wrong.Length;
                if (wrong.Length == 0)
                {
                    s.Text(3, "Không có câu sai cần ôn.");
                    s.Text(4, "");
                    return;
                }
                int i = wrong[page];
                var q = run.questions[i];
                var f = feedback[i];
                string correct = q.options != null
                    ? q.options.FirstOrDefault(o => o.id == f.correctOptionId)?.text
                    : string.Join(
                        "\n",
                        (f.correctPairs
                            ?? Array.Empty<MatchingPairDto>()).Select(pair => q.left.FirstOrDefault(x => x.id == pair.leftId)?.text
                                + " ↔ "
                                + q.right.FirstOrDefault(x => x.id == pair.rightId)?.text));
                s.Text(3, "Câu cần ôn " + (page + 1) + " / " + wrong.Length + " · Câu gốc " + (i + 1));
                s.Text(4, q.text + "\n\nĐáp án đúng: " + correct + "\n\n" + f.explanation);
                var t = s.texts[4];
                float h = Mathf.Max(278, t.GetPreferredValues(t.text, t.rectTransform.rect.width, 0).y);
                t.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, h);
                s.scrolls[1].content.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, h);
                s.scrolls[1].verticalNormalizedPosition = 1;
            }
            s.Click(1, () =>
            {
                page--;
                Render();
            });
            s.Click(2, () =>
            {
                page++;
                Render();
            });
            Render();
        }
    }
}
