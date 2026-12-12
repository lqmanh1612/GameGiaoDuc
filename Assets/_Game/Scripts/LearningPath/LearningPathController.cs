using System;
using System.Collections;
using System.Linq;
using GameGiaoDuc.Slice;
using UnityEngine;

namespace GameGiaoDuc.Learning
{
    public sealed partial class LearningPathController : MonoBehaviour
    {
        public LearningPathView view;
        private readonly SliceApi api = new SliceApi();
        private string endpoint = "http://localhost:3100/api/v1", lastError, sessionId, pendingAnswer, pendingItem;
        private bool busy;
        private TopicsDto topics;
        private TopicDto topic;
        private ClassroomDto classroom;
        private ClassroomsDto classrooms;
        private bool showingClassrooms;
        private string role, displayName;
        private PathDto path;
        private PathLevelDto selected;
        private PathQuestionDto question;
        private ResultDto result;
        private float deadline, scrollPosition = 1;
        private string currentMode;
        private readonly LessonMilestones milestones = new LessonMilestones();

        private void Start()
        {
            Application.runInBackground = true;
            view.Initialize();
            view.SetHomeAction(OpenHome);
            view.Splash();
            ReadStudentRoute();
            if (Application.platform == RuntimePlatform.WebGLPlayer
                && Uri.TryCreate(Application.absoluteURL, UriKind.Absolute, out var uri))
                endpoint = uri.GetLeftPart(UriPartial.Authority) + "/api/v1";
            api.BaseUrl = endpoint;
#if UNITY_EDITOR || DEVELOPMENT_BUILD
            var args = Environment.GetCommandLineArgs();
            if (Array.IndexOf(args, "--path-layout-qa") >= 0)
            {
                busy = true;
                StartCoroutine(LayoutQa());
                return;
            }
            for (int i = 0; i + 1 < args.Length; i++)
                if (args[i] == "--path-smoke-credentials")
                {
                    SmokeLogin(System.IO.File.ReadAllText(args[i + 1]));
                    return;
                }
#endif
            Run(Boot(), () => Run(Boot(), ShowLogin));
        }

        private void OnDestroy()
        {
            api.Cancel();
            StopAllCoroutines();
        }

        private void Update()
        {
            if ((view.Screen != "question" && view.Screen != "board") || question == null)
                return;
            float remaining = deadline - Time.realtimeSinceStartup;
            view.Timer(remaining, question.allowedSeconds);
            if (remaining <= 0 && !busy && lastError == null)
            {
                if (currentMode == "MATCHING_PAIRS")
                    AnswerBoard(view.BoardPairs());
                else
                    Answer(null);
            }
        }

        private void Run(IEnumerator action, Action retry)
        {
            if (busy)
                return;
            busy = true;
            lastError = null;
            view.Busy(true);
            StartCoroutine(RunFlow(action, retry));
        }

        private IEnumerator RunFlow(IEnumerator action, Action retry)
        {
            yield return action;
            busy = false;
            view.Busy(false);
            if (lastError != null)
                view.Error(
                    Message(lastError),
                    retry ?? ShowLogin,
                    ShowLogin,
                    lastError == "LOGIN_PORTAL_MISMATCH" ? "Không đúng khu vực đăng nhập" : null);
        }

        private IEnumerator Call<T>(string route, string body, Action<T> success)
        {
            lastError = null;
            yield return api.Send<T>(route, body, success, e => lastError = e);
        }

        private static string Message(string code)
        {
            switch (code)
            {
                case "LOGIN_REQUIRED":
                    return "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại; kết quả đã lưu vẫn được giữ.";
                case "INVALID_CREDENTIALS":
                    return "Tên đăng nhập hoặc mật khẩu chưa đúng.";
                case "LOGIN_PORTAL_MISMATCH":
                    return "Đây là khu vực học sinh. Vui lòng dùng tài khoản học sinh; giáo viên và Admin đăng nhập trong CMS.";
                case "LEVEL_LOCKED":
                    return "Bạn cần hoàn thành bài trước để mở bài này.";
                case "INSUFFICIENT_QUESTIONS":
                    return "Bài học chưa có đủ câu hỏi. Vui lòng chọn bài khác.";
                case "MODE_OR_CONTENT_UNAVAILABLE":
                    return "Phiên bản game chưa hỗ trợ bài này hoặc nội dung đã ngừng phát hành.";
                case "LOGIN_RATE_LIMIT":
                    return "Bạn đã thử đăng nhập nhiều lần. Vui lòng chờ trước khi thử lại.";
                case "CSRF_INVALID":
                    return "Phiên bảo mật đã thay đổi. Vui lòng đăng nhập lại.";
                case "TOPIC_NOT_FOUND":
                case "LEVEL_NOT_FOUND":
                    return "Bài học hoặc chủ đề không còn truy cập được. Hãy mở lại danh sách.";
                case "CLASS_CODE_INVALID":
                    return "Mã lớp không còn hiệu lực. Hãy hỏi giáo viên.";
                case "CLASS_MEMBERSHIP_REMOVED":
                    return "Bạn đã được gỡ khỏi lớp. Hãy liên hệ giáo viên.";
                case "CLASS_JOIN_RATE_LIMIT":
                    return "Bạn đã thử quá nhiều lần. Hãy chờ rồi thử lại.";
                case "CURRENT_PASSWORD_INVALID":
                    return "Mật khẩu hiện tại chưa đúng. Hãy kiểm tra và nhập lại.";
                case "USERNAME_EXISTS":
                    return "Tên đăng nhập đã được sử dụng. Hãy chọn tên khác.";
                case "REGISTRATION_RATE_LIMIT":
                    return "Bạn đã gửi nhiều yêu cầu đăng ký. Vui lòng chờ 10 phút rồi thử lại.";
                case "INVALID_REQUEST":
                    return "Thông tin chưa hợp lệ. Kiểm tra lại các trường vừa nhập.";
                case "EMAIL_LINK_INVALID":
                    return "Liên kết không hợp lệ, đã dùng hoặc đã hết hạn. Hãy yêu cầu liên kết mới.";
                case "EMAIL_UNAVAILABLE":
                    return "Máy chủ chưa gửi được email. Vui lòng thử lại sau khi dịch vụ gửi thư được cấu hình.";
                case "EMAIL_RATE_LIMIT":
                    return "Bạn vừa yêu cầu gửi thư. Hãy đợi một phút rồi thử lại.";
                case "ACCOUNT_CHANGED":
                    return "Tài khoản đã thay đổi trên thiết bị khác. Hãy đăng nhập lại.";
                case "ALREADY_AUTHENTICATED":
                    return "Bạn đang có phiên đăng nhập. Hãy đăng xuất trước khi tạo tài khoản khác.";
                case "PRACTICE_ACCESS_REVOKED":
                case "QUIZ_SET_NOT_FOUND":
                    return "Bộ câu hỏi không còn được chia sẻ với bạn. Hãy mở lại danh sách lớp.";
                case "PRACTICE_RUN_NOT_FOUND":
                    return "Không tìm thấy lượt luyện tập. Hãy xem lại lịch sử hoặc bắt đầu lượt mới.";
                case "PRACTICE_NOT_ENOUGH_QUESTIONS":
                    return "Bộ chưa đủ nội dung cho dạng luyện tập đã chọn. Hãy chọn dạng khác.";
                case "PRACTICE_SEQUENCE":
                case "PRACTICE_ALREADY_ANSWERED":
                case "PRACTICE_NOT_ACTIVE":
                    return "Lượt học đã được cập nhật. Hãy tải lại để xem đáp án đã lưu.";
                default:
                    return "Chưa nhận được kết quả xác nhận. Kiểm tra kết nối rồi thử lại; hệ thống sẽ kiểm tra trạng thái trước khi gửi lại đáp án.";
            }
        }

        private IEnumerator Boot()
        {
            yield return Call<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken);
            if (lastError != null)
                yield break;
            string id = null;
            yield return Call<AuthReply>("/auth/me", null, r =>
            {
                role = r.user.role;
                displayName = r.user.displayName;
                id = r.user.id;
            });
            if (lastError == "LOGIN_REQUIRED")
            {
                lastError = null;
                switch (initialStudentRoute)
                {
                    case "login":
                        ShowLogin();
                        break;
                    case "register":
                        StudentRegister();
                        break;
                    case "forgot":
                        StudentForgot();
                        break;
                    default:
                        StudentEntry();
                        break;
                }
                yield break;
            }
            if (lastError == null && role != "STUDENT")
            {
                ShowLogin();
                lastError = "LOGIN_PORTAL_MISMATCH";
                yield break;
            }
            if (lastError == null)
            {
                view.SetAccountAction(role == "STUDENT" ? OpenAccount : null);
                yield return AfterStudentLogin(id);
            }
        }

        private void ShowLogin()
        {
            workspace.ClearSecrets();
            milestones.Clear();
            studentQuiz = false;
            lastError = null;
            classroom = null;
            topic = null;
            showingClassrooms = false;
            view.SetAccountAction(null);
            view.Login(endpoint, Login, StudentRegister, StudentForgot, StudentEntry);
        }

        private void Login(string username, string password, string url)
        {
            endpoint = url;
            api.BaseUrl = url;
            Run(LoginFlow(username, password), ShowLogin);
        }

        private IEnumerator LoginFlow(string username, string password)
        {
            yield return Call<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken);
            if (lastError != null)
                yield break;
            string id = null;
            yield return Call<AuthReply>(
                "/auth/login",
                JsonUtility.ToJson(new PortalLoginBody { username = username, password = password }),
                r =>
                {
                    api.Csrf = r.csrfToken;
                    role = r.user.role;
                    displayName = r.user.displayName;
                    id = r.user.id;
                });
            if (lastError == null)
            {
                view.SetAccountAction(role == "STUDENT" ? OpenAccount : null);
                yield return AfterStudentLogin(id);
            }
        }

        private IEnumerator LoadTopics()
        {
            yield return Call<TopicsDto>("/topics" + ClassQuery, null, r => topics = r);
            if (lastError != null)
                yield break;
            topic = null;
            showingClassrooms = false;
            Action switchSection = role == "STUDENT" ? OpenClassrooms : null;
            view.Topics(topics, t =>
            {
                if (!string.IsNullOrEmpty(t.practiceUrl))
                {
                    Run(StudentSetFlow(), OpenClassrooms);
                    return;
                }
                topic = t;
                scrollPosition = 1;
                Run(LoadPath(true), RefreshPath);
            }, History, Logout,
                switchSection, classroom == null ? "Giáo trình" : classroom.name);
        }

        private string ClassQuery => classroom == null ? "" : "?classroomId=" + Uri.EscapeDataString(classroom.id);

        // The former two-card Home is bypassed. Navigation returns to curriculum.
        private void OpenHome()
        {
            if (busy)
                return;
            OpenCurriculum();
        }

        private void OpenAccount()
        {
            StudentAccount();
        }

        private void OpenCurriculum()
        {
            classroom = null;
            topic = null;
            Run(LoadTopics(), OpenCurriculum);
        }

        private void OpenClassrooms()
        {
            Run(LoadClassrooms(), OpenClassrooms);
        }

        private IEnumerator LoadClassrooms()
        {
            yield return Call<ClassroomsDto>("/classrooms", null, r => classrooms = r);
            if (lastError != null)
                yield break;
            classroom = null;
            topic = null;
            showingClassrooms = true;
            RenderClassrooms();
        }

        private void RenderClassrooms(string error = null)
        {
            workspace.Classes(classrooms, StudentChooseClass,
                code => Run(JoinClass(code), OpenClassrooms), OpenCurriculum, History, Logout, error);
        }

        private IEnumerator JoinClass(string code)
        {
            yield return Call<JoinClassReply>(
                "/classrooms/join",
                JsonUtility.ToJson(new JoinClassBody { code = code }),
                _ => { });
            if (lastError == "CLASS_CODE_INVALID"
                || lastError == "CLASS_MEMBERSHIP_REMOVED"
                || lastError == "CLASS_JOIN_RATE_LIMIT")
            {
                var message = Message(lastError);
                lastError = null;
                RenderClassrooms(message);
                yield break;
            }
            if (lastError == null)
                yield return LoadClassrooms();
        }

        private void BackToTopics()
        {
            Run(LoadTopics(), classroom == null ? OpenCurriculum : OpenClassrooms);
        }

        private void RefreshPath()
        {
            Run(LoadPath(true), RefreshPath);
        }

        private IEnumerator LoadPath(bool render)
        {
            yield return Call<PathDto>("/topics/" + topic.id + "/units" + ClassQuery, null, r => path = r);
            if (lastError != null)
                yield break;
            if (render)
                RenderPath();
        }

        private void RenderPath()
        {
            view.Path(path, scrollPosition, Detail, BackToTopics, History, Logout, OpenClassrooms, OpenAccount);
        }

        private void Detail(PathLevelDto level)
        {
            selected = level;
            scrollPosition = view.ScrollPosition;
            view.Detail(level, StartLevel);
        }

        private void StartLevel()
        {
            var request = NewSessionBody();
            Action retry = null;
            retry = () => Run(StartFlow(request), retry);
            retry();
        }

        private string NewSessionBody()
        {
            var key = Guid.NewGuid().ToString();
            return classroom == null
                ? JsonUtility.ToJson(new CreateSessionDto { levelId = selected.id, requestId = key })
                : JsonUtility.ToJson(new CreateClassSessionDto
                {
                    levelId = selected.id,
                    requestId = key,
                    classroomId = classroom.id
                });
        }

        private IEnumerator StartFlow(string body)
        {
            yield return Call<PathSessionDto>("/game-sessions", body, r =>
            {
                sessionId = r.id;
                milestones.Begin(r.id);
                if (view.lessonAudio)
                    view.lessonAudio.Begin(r.id);
                currentMode = r.gameMode;
                if (r.gameMode != "CLASSIC_QUIZ" && r.gameMode != "TRUE_FALSE" && r.gameMode != "MATCHING_PAIRS")
                    lastError = "MODE_OR_CONTENT_UNAVAILABLE";
            });
            if (lastError == null)
                yield return Current();
        }

        private void Next()
        {
            Run(Current(), Next);
        }

        private IEnumerator Current()
        {
            PathQuestionDto item = null;
            yield return Call<PathQuestionDto>("/game-sessions/" + sessionId + "/current-item", null, r => item = r);
            if (lastError != null)
                yield break;
            if (item.status == "READY_TO_FINISH" || item.status == "COMPLETED")
            {
                yield return FinishFlow();
                yield break;
            }
            if (item.status != (currentMode == "MATCHING_PAIRS" ? "BOARD" : "QUESTION"))
            {
                lastError = "SESSION_INCOMPLETE";
                yield break;
            }
            question = item;
            deadline = Time.realtimeSinceStartup
                + (float)(DateTimeOffset.Parse(item.deadlineAt) - DateTimeOffset.Parse(item.serverTime)).TotalSeconds;
            if (currentMode == "MATCHING_PAIRS")
                view.Board(item, AnswerBoard, Abandon);
            else
                view.Question(item, Answer, Abandon, currentMode == "TRUE_FALSE");
        }

        private void Answer(string selectedOption)
        {
            if (busy)
                return;
            pendingItem = question.id;
            pendingAnswer = selectedOption == null
                ? "{\"itemId\":\"" + pendingItem + "\",\"selectedOptionId\":null}"
                : JsonUtility.ToJson(new AnswerBody { itemId = pendingItem, selectedOptionId = selectedOption });
            Run(Submit(false), () => Run(Submit(true), () => Run(Submit(true), ShowLogin)));
        }

        private void AnswerBoard(MatchingPairDto[] pairs)
        {
            if (busy)
                return;
            view.LockBoard();
            pendingItem = question.id;
            pendingAnswer = JsonUtility.ToJson(new MatchingSubmitDto { itemId = pendingItem, pairs = pairs });
            Run(Submit(false), () => Run(Submit(true), () => Run(Submit(true), ShowLogin)));
        }

        private void ShowFeedback(PathFeedbackDto feedback)
        {
            if (view.lessonAudio)
                view.lessonAudio.Feedback(question.id, feedback.correct && !feedback.timedOut);
            milestones.Observe(
                question.id,
                question.sequence,
                question.totalItems,
                feedback.correct && !feedback.timedOut);
            if (currentMode == "MATCHING_PAIRS")
                view.BoardFeedback(feedback, question, ContinueAfterFeedback);
            else
                view.Feedback(feedback, ContinueAfterFeedback);
        }

        private void ContinueAfterFeedback()
        {
            if (busy || view.Screen != "feedback")
                return;
            var pending = milestones.Consume();
            if (pending != LessonMilestone.None)
            {
                if (view.lessonAudio)
                    view.lessonAudio.Milestone(pending);
                view.Milestone(pending, milestones.Completed, milestones.Total, currentMode == "MATCHING_PAIRS", () =>
                {
                    if (!busy && view.Screen == "milestone")
                        Next();
                });
                return;
            }
            Next();
        }

        private IEnumerator Submit(bool reconcile)
        {
            if (reconcile)
            {
                SessionStateDto state = null;
                yield return Call<SessionStateDto>("/game-sessions/" + sessionId, null, r => state = r);
                if (lastError != null)
                    yield break;
                if (state.lastItemId == pendingItem && state.feedback != null)
                {
                    ShowFeedback(state.feedback);
                    yield break;
                }
                PathQuestionDto current = null;
                yield return Call<PathQuestionDto>(
                    "/game-sessions/" + sessionId + "/current-item",
                    null,
                    r => current = r);
                if (lastError != null)
                    yield break;
                if (current.id != pendingItem)
                {
                    lastError = "SUBMISSION_CONFLICT";
                    yield break;
                }
            }
            yield return Call<PathFeedbackDto>(
                "/game-sessions/" + sessionId + "/submissions",
                pendingAnswer,
                r => ShowFeedback(r));
        }

        private IEnumerator FinishFlow()
        {
            SessionStateDto state = null;
            yield return Call<SessionStateDto>("/game-sessions/" + sessionId, null, r => state = r);
            if (lastError != null)
                yield break;
            if (state.status == "COMPLETED")
                result = state;
            else
            {
                yield return Call<ResultDto>("/game-sessions/" + sessionId + "/finish", "{}", r => result = r);
                if (lastError != null)
                    yield break;
            }
            yield return LoadPath(false);
            if (lastError == "TOPIC_NOT_FOUND" && classroom != null)
            {
                lastError = null;
                if (view.lessonAudio)
                    view.lessonAudio.Completed(sessionId);
                view.Results(
                    result,
                    selected,
                    null,
                    OpenClassrooms,
                    OpenClassrooms,
                    OpenClassrooms,
                    currentMode == "MATCHING_PAIRS",
                    false);
                yield break;
            }
            if (lastError != null)
                yield break;
            var nodes = path.units.SelectMany(u => u.levels).ToArray();
            int index = Array.FindIndex(nodes, l => l.id == result.levelId);
            var best = index >= 0 ? nodes[index] : selected;
            var next = index >= 0 && index + 1 < nodes.Length ? nodes[index + 1] : null;
            if (view.lessonAudio)
                view.lessonAudio.Completed(sessionId);
            view.Results(result, best, next, StartLevel, RefreshPath, () =>
            {
                RenderPath();
                if (next != null && next.isUnlocked && next.available)
                    Detail(next);
            }, currentMode == "MATCHING_PAIRS");
        }

        private void History()
        {
            if (view.Screen == "path")
                scrollPosition = view.ScrollPosition;
            StudentHistory();
        }

        private IEnumerator HistoryFlow()
        {
            yield return Call<HistoryReply>("/history", null, r => view.History(r, () =>
            {
                if (topic != null)
                    RefreshPath();
                else if (showingClassrooms)
                    OpenClassrooms();
                else if (view.ui.home)
                    OpenHome();
                else
                    BackToTopics();
            }));
        }

        private void Logout()
        {
            Run(LogoutFlow(), Logout);
        }

        private void ClearSignedInState()
        {
            api.Csrf = null;
            sessionId = null;
            topic = null;
            classroom = null;
            role = null;
            displayName = null;
            studentRunId = null;
            studentPending = null;
            studentAccountId = null;
            initialClass = null;
            initialRun = null;
            initialSet = null;
            initialStudentRoute = null;
            view.SetAccountAction(null);
        }

        private IEnumerator LogoutFlow()
        {
            yield return Call<AuthReply>("/auth/logout", "{}", _ => { });
            if (lastError == null)
            {
                ClearSignedInState();
                ShowLogin();
            }
        }

        private void Abandon()
        {
            view.ConfirmLeave(() => Run(AbandonFlow(), RefreshPath));
        }

        private IEnumerator AbandonFlow()
        {
            yield return Call<SessionReply>("/game-sessions/" + sessionId + "/abandon", "{}", _ => { });
            if (lastError == null)
                yield return LoadPath(true);
        }
#if UNITY_EDITOR || DEVELOPMENT_BUILD
        public void SmokeLogin(string json)
        {
            if (busy)
                return;
            var input = JsonUtility.FromJson<SmokeInput>(json);
            if (!string.IsNullOrEmpty(input.apiRoot))
                endpoint = input.apiRoot;
            api.BaseUrl = endpoint;
            busy = true;
            StartCoroutine(Smoke(input));
        }

        private string EvidenceDirectory()
        {
            var args = Environment.GetCommandLineArgs();
            for (int i = 0; i + 1 < args.Length; i++)
                if (args[i] == "--path-evidence")
                    return args[i + 1];
            return null;
        }

        private IEnumerator Capture(string name)
        {
            yield return null;
            yield return new WaitForEndOfFrame();
            var dir = EvidenceDirectory();
            if (dir != null && Application.platform != RuntimePlatform.WebGLPlayer)
            {
                System.IO.Directory.CreateDirectory(dir);
                ScreenCapture.CaptureScreenshot(System.IO.Path.Combine(dir, name + ".png"));
            }
            Debug.Log("LP_SMOKE_SCREEN " + name);
        }

        private IEnumerator Smoke(SmokeInput input)
        {
            var proof = new AuthProof { platform = Application.platform.ToString() };
            yield return LoginFlow(input.DEMO_USERNAME, input.DEMO_PASSWORD);
            if (lastError != null)
            {
                Debug.LogError("LP_SMOKE_ERROR " + lastError);
                busy = false;
                yield break;
            }
            proof.login = true;
            if (view.Screen == "home")
                yield return LoadTopics();
            yield return Call<AuthReply>("/auth/me", null, _ => proof.authenticated = true);
            if (!string.IsNullOrEmpty(input.classCode))
            {
                yield return LoadClassrooms();
                if (lastError == null)
                    yield return JoinClass(input.classCode);
                classroom = classrooms?.classrooms.SingleOrDefault();
                if (classroom == null || lastError != null)
                {
                    Debug.LogError("LP_SMOKE_CLASS_ERROR " + lastError);
                    busy = false;
                    yield break;
                }
                yield return Capture("00-class-membership");
                yield return LoadTopics();
                if (lastError != null)
                {
                    Debug.LogError("LP_SMOKE_CLASS_ERROR " + lastError);
                    busy = false;
                    yield break;
                }
            }
            topic = string.IsNullOrEmpty(input.topicId)
                ? topics.topics[0]
                : topics.topics.Single(t => t.id == input.topicId);
            yield return LoadPath(true);
            yield return Capture("01-learning-path");
            selected = path.units.SelectMany(u => u.levels).First(l => l.isUnlocked
                && l.available
                && (string.IsNullOrEmpty(input.levelId) || l.id == input.levelId));
            view.Detail(selected, StartLevel);
            yield return Capture("02-level-detail");
            view.CloseModal();
            yield return StartFlow(NewSessionBody());
            int safety = 0;
            while ((view.Screen == "question" || view.Screen == "board") && safety++ < 100 && lastError == null)
            {
                if (currentMode == "MATCHING_PAIRS")
                {
                    foreach (var left in question.left.Take(
                        input.matchingTimeoutFirst && safety == 1 ? question.left.Length - 1 : question.left.Length))
                    {
                        var expected = input.matchingAnswers.First(a => a.boardText == question.text
                            && a.leftText == left.text);
                        var right = question.right.First(r => r.text == expected.rightText);
                        view.SelectBoardPair(left.id, right.id);
                    }
                    if (safety == 1)
                        yield return Capture("03-matching-board");
                    pendingItem = question.id;
                    pendingAnswer = JsonUtility.ToJson(new MatchingSubmitDto
                    {
                        itemId = question.id,
                        pairs = view.BoardPairs()
                    });
                }
                else
                {
                    if (safety == 1)
                        yield return Capture("03-classic-quiz");
                    pendingItem = question.id;
                    pendingAnswer = JsonUtility.ToJson(new AnswerBody
                    {
                        itemId = question.id,
                        selectedOptionId = question.options[0].id
                    });
                }
                if (currentMode == "MATCHING_PAIRS" && input.matchingTimeoutFirst && safety == 1)
                {
                    busy = false;
                    while (view.Screen == "board" && lastError == null)
                        yield return null;
                    while (busy)
                        yield return null;
                    busy = true;
                }
                else
                {
                    if (currentMode == "MATCHING_PAIRS")
                        view.LockBoard();
                    yield return Submit(false);
                }
                if (safety == 1)
                    yield return Capture("04-feedback");
                if (lastError != null)
                    break;
                yield return Current();
            }
            if (lastError != null || view.Screen != "result")
            {
                Debug.LogError("LP_SMOKE_ERROR " + lastError);
                busy = false;
                yield break;
            }
            yield return Capture("05-result");
            Debug.Log("LP_SMOKE_RESULT " + JsonUtility.ToJson(result));
            var dir = EvidenceDirectory();
            if (dir != null)
                System.IO.File.WriteAllText(
                    System.IO.Path.Combine(dir, "windows-result.json"),
                    JsonUtility.ToJson(result, true));
            yield return HistoryFlow();
            yield return Capture("06-history");
            if (!string.IsNullOrEmpty(input.classCode))
            {
                string joinedId = classroom.id;
                yield return LogoutFlow();
                if (lastError == null)
                    yield return LoginFlow(input.DEMO_USERNAME, input.DEMO_PASSWORD);
                if (lastError == null)
                    yield return LoadClassrooms();
                if (lastError == null && classrooms.classrooms.Any(item => item.id == joinedId))
                    Debug.Log("LP_CLASS_RELOGIN_PASS");
                else
                    Debug.LogError("LP_SMOKE_CLASS_RELOGIN_ERROR " + lastError);
                busy = false;
                view.Busy(false);
                yield break;
            }
            Debug.Log("LP_AUTH_READY_FOR_EXPIRY");
            yield return new WaitForSecondsRealtime(Mathf.Max(20, input.expiryWaitSeconds));
            yield return Call<AuthReply>("/auth/me", null, _ => { });
            proof.expired = lastError == "LOGIN_REQUIRED";
            lastError = null;
            yield return LoginFlow(input.DEMO_USERNAME, input.DEMO_PASSWORD);
            proof.relogin = lastError == null;
            yield return LogoutFlow();
            yield return Call<AuthReply>("/auth/me", null, _ => { });
            proof.logout = lastError == "LOGIN_REQUIRED";
            lastError = null;
            yield return Capture("07-logout");
            Debug.Log("LP_AUTH_PROOF " + JsonUtility.ToJson(proof));
            if (dir != null)
                System.IO.File.WriteAllText(
                    System.IO.Path.Combine(dir, "windows-auth.json"),
                    JsonUtility.ToJson(proof, true));
            busy = false;
            view.Busy(false);
        }
#endif
    }
}
