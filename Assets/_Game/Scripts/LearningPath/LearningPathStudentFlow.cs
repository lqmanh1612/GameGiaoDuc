using System;
using System.Collections;
using System.Linq;
using GameGiaoDuc.Practice;
using GameGiaoDuc.Slice;
using UnityEngine;

namespace GameGiaoDuc.Learning
{
    public sealed partial class LearningPathController
    {
        public StudentWorkspaceView workspace;
        private StudentSetsReply studentSets;
        private StudentSet studentSet;
        private StudentPracticeRun studentRun;
        private string studentRunId, studentMode = "CLASSIC_QUIZ", lastClassic = "CLASSIC_QUIZ", studentPending;
        private int studentPendingIndex, studentHistoryOffset;
        private bool studentQuiz;
        private string studentAccountId, initialStudentRoute;
        private string initialClass, initialSet, initialRun;

        private void ReadStudentRoute()
        {
            if (!Uri.TryCreate(Application.absoluteURL, UriKind.Absolute, out var uri))
                return;
            foreach (var part in uri.Query.TrimStart('?').Split('&'))
            {
                var fields = part.Split('=', 2);
                if (fields.Length != 2)
                    continue;
                var value = Uri.UnescapeDataString(fields[1]);
                if (fields[0] == "student")
                    initialStudentRoute = value;
                else if (Guid.TryParse(value, out _))
                {
                    if (fields[0] == "classroomId")
                        initialClass = value;
                    else if (fields[0] == "quizSetId")
                        initialSet = value;
                    else if (fields[0] == "run")
                        initialRun = value;
                }
            }
        }

        private void StudentEntry()
        {
            workspace.ClearSecrets();
            view.SetAccountAction(null);
            workspace.Entry(ShowLogin, StudentRegister, () => OpenStaffCms("teacher"), () => OpenStaffCms("admin"));
        }

        private void OpenStaffCms(string portal) => Application.OpenURL(LoginPortalLinks.PortalUrl(endpoint, portal));

        private IEnumerator AfterStudentLogin(string id)
        {
            if (studentAccountId != null && studentAccountId != id)
            {
                studentRunId = null;
                studentPending = null;
                initialRun = null;
                initialClass = null;
                initialSet = null;
            }
            studentAccountId = id;
            if (studentRunId != null)
            {
                bool pending = studentPending != null;
                yield return StudentLoadRun(studentRunId, pending);
                if (pending && lastError == null)
                {
                    if (StudentPracticeRules.CanResume(studentRun))
                        yield return StudentAnswer(true);
                    else
                    {
                        studentPending = null;
                        StudentResults();
                    }
                }
                yield break;
            }
            if (initialRun != null)
            {
                string target = initialRun;
                initialRun = null;
                yield return StudentLoadRun(target);
                yield break;
            }
            string requested = initialStudentRoute;
            initialStudentRoute = null;
            if (requested == "history")
            {
                yield return StudentHistoryFlow();
                yield break;
            }
            if (requested == "settings")
            {
                yield return StudentAccountFlow();
                yield break;
            }
            if (initialClass != null)
            {
                ClassroomsDto all = null;
                yield return Call<ClassroomsDto>("/classrooms", null, r => all = r);
                if (lastError != null)
                    yield break;
                var target = all.classrooms.FirstOrDefault(c => c.id == initialClass);
                initialClass = null;
                if (target != null)
                {
                    classroom = target;
                    string set = initialSet;
                    initialSet = null;
                    yield return StudentSetFlow(set);
                    yield break;
                }
            }
            if (requested == "classes")
            {
                yield return LoadClassrooms();
                yield break;
            }
            yield return LoadTopics();
        }

        private void StudentChooseClass(ClassroomDto chosen)
        {
            classroom = chosen;
            topic = null;
            Run(StudentSetFlow(), OpenClassrooms);
        }

        private IEnumerator StudentSetFlow(string selectedId = null)
        {
            yield return Call<StudentSetsReply>(
                "/practice/quiz-sets?classroomId=" + Uri.EscapeDataString(classroom.id),
                null,
                r => studentSets = r);
            if (lastError != null)
                yield break;
            studentRunId = null;
            studentQuiz = false;
            studentPending = null;
            var selected = selectedId == null ? null : studentSets.quizSets.FirstOrDefault(s => s.id == selectedId);
            if (selected != null || studentSets.quizSets.Length == 1)
            {
                studentSet = selected ?? studentSets.quizSets[0];
                StudentGames();
            }
            else
                workspace.Sets(classroom.name, studentSets, s =>
                {
                    studentSet = s;
                    StudentGames();
                }, OpenClassrooms);
        }

        private void StudentGames()
        {
            studentQuiz = false;
            studentRunId = null;
            studentPending = null;
            workspace.Games(studentSet, studentSets.modes, studentMode, StudentSelectMode, StudentBegin, () =>
            {
                if (studentSets.quizSets.Length == 1)
                    OpenClassrooms();
                else
                    Run(StudentSetFlow(""), OpenClassrooms);
            });
        }

        private void StudentSelectMode(string mode)
        {
            if (mode == "CLASSIC")
                mode = lastClassic;
            if (!StudentPracticeRules.Modes.Contains(mode))
                return;
            studentMode = mode;
            if (StudentPracticeRules.Quiz(mode))
                lastClassic = mode;
            StudentGames();
        }

        private void StudentBegin()
        {
            if (!StudentPracticeRules.CanPlay(studentSet, studentSets.modes.Get(studentMode)))
                return;
            var body = JsonUtility.ToJson(new PracticeStart
            {
                classroomId = classroom.id,
                quizSetId = studentSet.id,
                mode = studentMode,
                requestId = Guid.NewGuid().ToString()
            });
            Action retry = null;
            retry = () => Run(StudentCreate(body), retry);
            retry();
        }

        private IEnumerator StudentCreate(string body)
        {
            PracticeRunId made = null;
            yield return Call<PracticeRunId>("/practice/runs", body, r => made = r);
            if (lastError != null)
                yield break;
            studentPending = null;
            yield return StudentLoadRun(made.id);
        }

        private IEnumerator StudentLoadRun(string id, bool resultsOnly = false)
        {
            studentRunId = id;
            yield return Call<StudentPracticeRun>(
                "/practice/runs/" + Uri.EscapeDataString(id),
                null,
                r => studentRun = r);
            if (lastError != null)
                yield break;
            studentRun.feedback ??= Array.Empty<StudentPracticeFeedback>();
            studentMode = studentRun.mode;
            classroom = new ClassroomDto { id = studentRun.classroomId, name = "Lớp của tôi" };
            if (!StudentPracticeRules.Quiz(studentRun.mode)
                && !resultsOnly
                && studentRun.status == "ACTIVE"
                && studentRun.feedback.Length == 0)
            {
                studentQuiz = false;
                PracticeRunClient.UseNative(endpoint, id, studentMode, StudentReturnFromArcade);
                view.HideForArcade(true);
                var root = studentMode == "KNOWLEDGE_DEFENSE" ? workspace.defenseRoot : workspace.brawlRoot;
                root.SetActive(true);
                yield break;
            }
            if (!resultsOnly && StudentPracticeRules.CanResume(studentRun))
            {
                studentQuiz = true;
                StudentQuestion();
            }
            else
                StudentResults();
        }

        private void StudentReturnFromArcade()
        {
            workspace.defenseRoot.SetActive(false);
            workspace.brawlRoot.SetActive(false);
            PracticeRunClient.ClearNative();
            view.HideForArcade(false);
            StudentBackToSet();
        }

        private void StudentBackToSet()
        {
            var setId = studentRun?.quizSetId ?? studentSet?.id;
            studentQuiz = false;
            studentRunId = null;
            studentPending = null;
            Run(StudentSetFlow(setId), OpenClassrooms);
        }

        private PathQuestionDto StudentQuestionData(int index)
        {
            var q = studentRun.questions[index];
            return new PathQuestionDto
            {
                id = index.ToString(),
                text = q.text,
                sequence = index + 1,
                totalItems = studentRun.questions.Length,
                options = q.options,
                left = q.left,
                right = q.right,
                totalPairs = q.left?.Length ?? 0,
                allowedSeconds = 1
            };
        }

        private void StudentQuestion()
        {
            int index = studentRun.feedback.Length;
            if (index >= studentRun.questions.Length)
            {
                StudentResults();
                return;
            }
            var q = StudentQuestionData(index);
            if (studentRun.mode == "MATCHING_PAIRS")
                view.PracticeBoard(q, pairs =>
                {
                    if (pairs.Length != q.left.Length)
                    {
                        view.Error(
                            "Hãy ghép đủ các cặp trước khi nộp bảng luyện tập.",
                            () => { },
                            ShowLogin,
                            "Chưa ghép đủ");
                        return;
                    }
                    StudentSubmit(JsonUtility.ToJson(new StudentPairAnswer { index = index, pairs = pairs }), index);
                }, StudentLeave);
            else
                view.PracticeQuestion(
                    q,
                    option => StudentSubmit(
                        JsonUtility.ToJson(new StudentOptionAnswer { index = index, optionId = option }),
                        index),
                    StudentLeave,
                    studentRun.mode == "TRUE_FALSE");
        }

        private void StudentSubmit(string body, int index)
        {
            if (busy)
                return;
            if (studentPending != null && studentPending != body)
            {
                view.Error(
                    "Hãy thử lại đúng đáp án vừa nộp để xác nhận kết quả.",
                    () => StudentRetrySubmit(),
                    ShowLogin);
                return;
            }
            studentPending = body;
            studentPendingIndex = index;
            Run(StudentAnswer(false), StudentRetrySubmit);
        }

        private void StudentRetrySubmit() => Run(StudentAnswer(true), StudentRetrySubmit);

        private IEnumerator StudentAnswer(bool reconcile)
        {
            StudentPracticeFeedback answer = null;
            if (reconcile)
            {
                yield return Call<StudentPracticeRun>("/practice/runs/" + studentRunId, null, r => studentRun = r);
                if (lastError != null)
                    yield break;
                if (studentRun.feedback.Length > studentPendingIndex)
                    answer = studentRun.feedback[studentPendingIndex];
                else if (!StudentPracticeRules.CanResume(studentRun))
                {
                    studentPending = null;
                    StudentResults();
                    yield break;
                }
            }
            if (answer == null)
            {
                yield return Call<StudentPracticeFeedback>(
                    "/practice/runs/" + studentRunId + "/answers",
                    studentPending,
                    r => answer = r);
                if (lastError != null)
                    yield break;
            }
            yield return Call<StudentPracticeRun>("/practice/runs/" + studentRunId, null, r => studentRun = r);
            if (lastError != null)
                yield break;
            studentPending = null;
            var q = StudentQuestionData(studentPendingIndex);
            view.PracticeFeedback(answer, q, studentRun.mode == "MATCHING_PAIRS", () =>
            {
                if (!busy)
                {
                    if (StudentPracticeRules.CanResume(studentRun))
                        StudentQuestion();
                    else
                        StudentResults();
                }
            });
        }

        private void StudentLeave()
        {
            view.ConfirmLeave(() =>
            {
                studentQuiz = false;
                StudentBackToSet();
            });
        }

        private void StudentResults()
        {
            studentQuiz = false;
            workspace.Results(
                studentRun,
                StudentReplay,
                StudentBackToSet,
                () => workspace.Review(studentRun, StudentResults),
                () =>
                {
                    studentQuiz = true;
                    StudentQuestion();
                });
        }

        private void StudentReplay()
        {
            var body = JsonUtility.ToJson(new PracticeStart
            {
                classroomId = studentRun.classroomId,
                quizSetId = studentRun.quizSetId,
                mode = studentRun.mode,
                requestId = Guid.NewGuid().ToString()
            });
            Action retry = null;
            retry = () => Run(StudentCreate(body), retry);
            retry();
        }

        private void StudentHistory()
        {
            studentHistoryOffset = 0;
            Run(StudentHistoryFlow(), StudentHistory);
        }

        private IEnumerator StudentHistoryFlow()
        {
            yield return Call<StudentPracticeHistory>(
                "/practice/history?limit=30&offset=" + studentHistoryOffset,
                null,
                r => workspace.History(r, row => Run(
                    StudentLoadRun(row.id),
                    StudentHistory), StudentOfficialHistory, OpenHome, () =>
            {
                studentHistoryOffset = r.offset + r.limit < r.total ? r.offset + r.limit : 0;
                Run(StudentHistoryFlow(), StudentHistory);
            }, r.offset > 0));
        }

        private void StudentOfficialHistory() => Run(StudentOfficialHistoryFlow(), StudentOfficialHistory);

        private IEnumerator StudentOfficialHistoryFlow()
        {
            yield return Call<HistoryReply>(
                "/history",
                null,
                r => workspace.OfficialHistory(r, StudentHistory, OpenHome));
        }

        private void StudentAccount() => Run(StudentAccountFlow(), StudentAccount);

        private IEnumerator StudentAccountFlow(string notice = null)
        {
            yield return Call<StudentAccountReply>("/account", null, r =>
            {
                UiScreen screen = null;
                screen = workspace.Profile(
                    r.user,
                    () => StudentSaveProfile(screen),
                    () => StudentChangePassword(screen),
                    () => StudentSendEmail(screen),
                    StudentVerifyEmail,
                    OpenHome,
                    Logout,
                    notice);
            });
        }

        private void StudentSaveProfile(UiScreen s)
        {
            string name = s.inputs[0].text.Trim();
            if (name.Length == 0)
            {
                workspace.Notice(s, "Hãy nhập tên hiển thị.", true);
                return;
            }
            Run(StudentSaveNameFlow(JsonUtility.ToJson(new StudentNameBody { displayName = name })), StudentAccount);
        }

        private IEnumerator StudentSaveNameFlow(string body)
        {
            yield return Call<StudentAccountReply>("/account/profile", body, r => displayName = r.user.displayName);
            if (lastError == null)
                yield return StudentAccountFlow("Đã lưu tên hiển thị.");
        }

        private void StudentChangePassword(UiScreen s)
        {
            if (!StudentPracticeRules.Password(s.inputs[2].text) || s.inputs[2].text != s.inputs[3].text)
            {
                workspace.Notice(s, "Mật khẩu mới cần 12–72 ký tự, tối đa 72 byte UTF-8 và xác nhận phải khớp.", true);
                return;
            }
            string body = JsonUtility.ToJson(new StudentPasswordBody
            {
                currentPassword = s.inputs[1].text,
                newPassword = s.inputs[2].text,
                confirmation = s.inputs[3].text
            });
            workspace.ClearSecrets();
            Run(StudentPasswordFlow(body), ShowLogin);
        }

        private IEnumerator StudentPasswordFlow(string body)
        {
            yield return Call<StudentOk>("/account/password", body, _ => { });
            if (lastError == null)
            {
                api.Csrf = null;
                studentRunId = null;
                studentPending = null;
                ShowLogin();
            }
        }

        private void StudentSendEmail(UiScreen s)
        {
            string body = JsonUtility.ToJson(new StudentEmailBody
            {
                email = s.inputs[4].text.Trim(),
                currentPassword = s.inputs[5].text
            });
            workspace.ClearSecrets();
            Run(StudentEmailFlow(body), StudentAccount);
        }

        private IEnumerator StudentEmailFlow(string body)
        {
            StudentOk response = null;
            yield return Call<StudentOk>("/account/email", body, r => response = r);
            if (lastError == null)
                yield return StudentAccountFlow(response.message);
        }

        private void StudentRegister()
        {
            UiScreen s = null;
            s = workspace.Form(workspace.register, "student-register", () => StudentRegisterSubmit(s), ShowLogin);
        }

        private void StudentRegisterSubmit(UiScreen s)
        {
            if (!StudentPracticeRules.Password(s.inputs[3].text)
                || s.inputs[3].text != s.inputs[4].text
                || string.IsNullOrWhiteSpace(s.inputs[0].text)
                || string.IsNullOrWhiteSpace(s.inputs[1].text))
            {
                workspace.Notice(
                    s,
                    "Nhập tên đăng nhập, tên hiển thị; mật khẩu 12–72 ký tự và xác nhận khớp, tối đa 72 byte UTF-8.",
                    true);
                return;
            }
            var body = new StudentEmailRegistration
            {
                username = s.inputs[0].text.Trim(),
                displayName = s.inputs[1].text.Trim(),
                password = s.inputs[3].text,
                email = s.inputs[2].text.Trim()
            };
            string payload = body.email.Length > 0
                ? JsonUtility.ToJson(body)
                : JsonUtility.ToJson(new StudentRegistration
                {
                    username = body.username,
                    displayName = body.displayName,
                    password = body.password
                });
            Run(StudentRegistrationFlow(payload, s), () => StudentRegisterSubmit(s));
        }

        private IEnumerator StudentRegistrationFlow(string body, UiScreen s)
        {
            yield return Call<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken);
            if (lastError != null)
                yield break;
            yield return Call<StudentOk>("/auth/register", body, _ => { });
            if (lastError == "ALREADY_AUTHENTICATED")
            {
                lastError = null;
                workspace.Notice(
                    s,
                    "Đang có tài khoản đăng nhập. Để tạo tài khoản mới, hãy đăng xuất phiên hiện tại.",
                    true);
                s.buttons[0].GetComponentInChildren<TMPro.TextMeshProUGUI>().text = "Đăng xuất để đăng ký";
                s.Click(0, () => SwitchToRegistration(s));
                yield break;
            }
            if (lastError == "USERNAME_EXISTS"
                || lastError == "INVALID_REQUEST"
                || lastError == "REGISTRATION_RATE_LIMIT")
            {
                workspace.Notice(s, Message(lastError), true);
                lastError = null;
                yield break;
            }
            if (lastError != null)
                yield break;
            foreach (var input in s.inputs)
            {
                input.text = "";
                input.interactable = false;
            }
            workspace.Notice(s, "Đã tạo tài khoản học sinh. Hãy đăng nhập để bắt đầu.");
            s.buttons[0].GetComponentInChildren<TMPro.TextMeshProUGUI>().text = "Đăng nhập";
            s.Click(0, ShowLogin);
        }

        private void SwitchToRegistration(UiScreen form)
        {
            Run(EndSessionForRegistration(form), () => SwitchToRegistration(form));
        }

        private IEnumerator EndSessionForRegistration(UiScreen form)
        {
            yield return Call<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken);
            if (lastError != null)
                yield break;
            yield return Call<AuthReply>("/auth/logout", "{}", _ => { });
            if (lastError != null && lastError != "LOGIN_REQUIRED")
                yield break;
            lastError = null;
            ClearSignedInState();
            form.buttons[0].GetComponentInChildren<TMPro.TextMeshProUGUI>().text = "Tạo tài khoản";
            form.Click(0, () => StudentRegisterSubmit(form));
            workspace.Notice(form, "Bạn có thể tạo tài khoản học sinh với thông tin đang điền.");
        }

        private void StudentForgot()
        {
            UiScreen s = null;
            s = workspace.Form(workspace.recovery, "student-forgot", () =>
            {
                if (string.IsNullOrWhiteSpace(s.inputs[0].text))
                {
                    workspace.Notice(s, "Nhập tên đăng nhập hoặc email đã xác minh.", true);
                    return;
                }
                Run(
                    StudentRecoveryFlow(
                        JsonUtility.ToJson(new StudentResetRequest { identifier = s.inputs[0].text.Trim() }),
                        s),
                    StudentForgot);
            }, ShowLogin);
            s.Click(2, StudentResetPassword);
        }

        private IEnumerator StudentRecoveryFlow(string body, UiScreen s)
        {
            yield return Call<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken);
            if (lastError != null)
                yield break;
            yield return Call<StudentOk>("/auth/password-reset/request", body, r => workspace.Notice(s, r.message));
        }

        private void StudentVerifyEmail() => StudentTokenForm(false);

        private void StudentResetPassword() => StudentTokenForm(true);

        private void StudentTokenForm(bool reset)
        {
            UiScreen s = null;
            s = workspace.Form(reset
                ? workspace.passwordReset
                : workspace.emailVerify, reset ? "student-reset" : "student-verify", () =>
            {
                if (!StudentPracticeRules.EmailToken(
                    s.inputs[0].text,
                    endpoint,
                    reset ? "reset" : "verify",
                    out var token))
                {
                    workspace.Notice(s, "Dán liên kết đúng máy chủ từ thư gốc hoặc mã liên kết 64 ký tự.", true);
                    return;
                }
                if (reset && (!StudentPracticeRules.Password(s.inputs[1].text) || s.inputs[1].text != s.inputs[2].text))
                {
                    workspace.Notice(s, "Mật khẩu cần 12–72 ký tự, tối đa 72 byte UTF-8 và xác nhận khớp.", true);
                    return;
                }
                string body = reset
                    ? JsonUtility.ToJson(new StudentResetBody
                    {
                        token = token,
                        newPassword = s.inputs[1].text,
                        confirmation = s.inputs[2].text
                    })
                    : JsonUtility.ToJson(new StudentEmailToken { token = token });
                workspace.ClearSecrets();
                Run(StudentRedeemFlow(body, reset, s), () => StudentTokenForm(reset));
            }, reset ? ShowLogin : StudentAccount);
        }

        private IEnumerator StudentRedeemFlow(string body, bool reset, UiScreen s)
        {
            yield return Call<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken);
            if (lastError != null)
                yield break;
            yield return Call<StudentOk>(
                reset ? "/auth/password-reset/complete" : "/auth/email/verify",
                body,
                _ => { });
            if (lastError != null)
                yield break;
            api.Csrf = null;
            studentRunId = null;
            studentPending = null;
            foreach (var input in s.inputs)
                input.interactable = false;
            workspace.Notice(
                s,
                reset
                    ? "Đã đặt lại mật khẩu. Các thiết bị đã đăng xuất; hãy đăng nhập bằng mật khẩu mới."
                    : "Đã xác minh email. Các thiết bị đã đăng xuất; hãy đăng nhập lại.");
            s.Click(0, ShowLogin);
            s.buttons[0].GetComponentInChildren<TMPro.TextMeshProUGUI>().text = "Đăng nhập";
        }
    }
}
