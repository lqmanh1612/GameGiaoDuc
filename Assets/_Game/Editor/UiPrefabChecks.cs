using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using UnityEditor;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;

public static class UiPrefabChecks
{
    [MenuItem("GameGiaoDuc/UI/Validate Prefab Runtime (Play Mode)")]
    public static void Validate()
    {
        if (!Application.isPlaying)
            throw new InvalidOperationException("Enter Play Mode first.");
        var catalog = AssetDatabase.LoadAssetAtPath<LearningUiCatalog>(
            "Assets/_Game/Prefabs/UI/Screens/LearningUiCatalog.asset");
        if (!catalog)
            throw new InvalidOperationException("Missing UI catalog.");
        bool hadMotion = PlayerPrefs.HasKey("reducedMotion");
        int previousMotion = PlayerPrefs.GetInt("reducedMotion", 0);
        var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        if (!v || !v.GetComponent<LearningSceneScreens>())
            throw new InvalidOperationException("Open the authored LearningPath scene first.");
        var go = v.gameObject;
        var controller = v.GetComponent<LearningPathController>();
        bool enabled = controller && controller.enabled;
        if (controller)
        {
            controller.StopAllCoroutines();
            controller.enabled = false;
        }
        v.ui = catalog;
        v.theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        v.answerPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(
            "Assets/_Game/Prefabs/UI/AnswerButton.prefab").GetComponent<Button>();
        var passed = new List<string>();
        try
        {
            PlayerPrefs.SetInt("reducedMotion", 1);
            v.Initialize();
            var shell = go.GetComponentInChildren<UiShell>();
            Action<string, bool> check = (name, value) =>
            {
                if (!value)
                    throw new Exception("UI regression: " + name);
                passed.Add(name);
            };
            Func<UiScreen> screen = () => go.GetComponentsInChildren<UiScreen>().First(s => s.transform.parent == shell.body);
            Func<UiScreen> modal = () => go.GetComponentsInChildren<UiScreen>().First(s => s.transform.parent == shell.overlay);
            Action<Button> click = b =>
            {
                if (!b.interactable || !b.gameObject.activeInHierarchy)
                    throw new Exception("Button not interactable");
                b.onClick.Invoke();
            };
            check("settings entry label", shell.motion.GetComponentInChildren<TextMeshProUGUI>().text == "Cài đặt");
            click(shell.motion);
            check(
                "settings opens without toggling motion",
                GameSettingsPanel.IsOpen && PlayerPrefs.GetInt("reducedMotion") == 1);
            GameSettingsPanel.Instance.Close();
            v.Splash();
            int login = 0;
            v.Login("test-api", (u, p, url) =>
            {
                if (u != "demo" || url != "test-api")
                    throw new Exception("Auth binding mismatch");
                login++;
            });
            check("login starts without demo account", screen().inputs[0].text == "");
            screen().inputs[0].text = "demo";
            click(screen().buttons[0]);
            check("login callback once", login == 1);
            var entry = screen().GetComponent<LoginPortalLinks>();
            check("role portal prefab binding", entry && entry.teacher && entry.admin && entry.settings);
            string destination = "";
            entry.Initialize("https://school.example/api/v1", url => destination = url);
            check(
                "connection hidden initially",
                !entry.endpoint.gameObject.activeSelf && entry.accountHelp.gameObject.activeSelf);
            click(entry.teacher);
            check("teacher portal URL", destination == "https://school.example/cms/?portal=teacher");
            click(entry.admin);
            check("admin portal URL", destination == "https://school.example/cms/?portal=admin");
            click(entry.settings);
            check(
                "advanced connection shown",
                entry.endpoint.gameObject.activeSelf && !entry.accountHelp.gameObject.activeSelf);
            click(entry.settings);
            check("advanced connection collapsed", !entry.endpoint.gameObject.activeSelf);
            bool denied = false;
            try
            {
                LoginPortalLinks.PortalUrl("javascript:alert(1)", "admin");
            }
            catch (ArgumentException)
            {
                denied = true;
            }
            check("portal rejects non-http URL", denied);
            check(
                "prefab root layout",
                ((RectTransform)screen().transform).sizeDelta == ((RectTransform)catalog.login.transform).sizeDelta);
            int topic = 0, history = 0, logout = 0, back = 0, select = 0;
            v.Topics(new TopicsDto { topics = new[] { new TopicDto { id = "topic", title = "Tiếng Việt" } } }, t =>
            {
                if (t.id != "topic")
                    throw new Exception("Wrong topic");
                topic++;
            }, () => history++, () => logout++);
            click(screen().buttons[0]);
            click(screen().buttons[1]);
            click(screen().content.GetComponentInChildren<Button>());
            check("topic/history/logout buttons", topic == 1 && history == 1 && logout == 1);
            var level = new PathLevelDto
            {
                id = "level",
                title = "Bài học",
                available = true,
                isUnlocked = true,
                count = 10,
                seconds = 15,
                passPercent = 60,
                gameMode = "CLASSIC_QUIZ"
            };
            v.Path(new PathDto
            {
                topic = new TopicDto { title = "Chủ đề" },
                totalLevels = 12,
                units = new[] { new UnitDto {
                    title = "Chương",
                    order = 1,
                    levels = Enumerable.Repeat(level, 12).ToArray()
                    } }
            }, 0, l =>
        {
            if (l.id != "level")
                throw new Exception("Wrong level");
            select++;
        }, () => back++, () => history++, () => logout++);
            click(screen().buttons[0]);
            click(screen().buttons[1]);
            click(screen().buttons[2]);
            click(screen().content.GetComponentInChildren<Button>());
            check(
                "path buttons and 12 nodes",
                back == 1
                    && history == 2
                    && logout == 2
                    && select == 1
                    && screen().content.GetComponentsInChildren<Button>().Length == 12);
            int start = 0;
            v.Detail(level, () => start++);
            click(modal().buttons[1]);
            check("detail close", !shell.overlay.gameObject.activeSelf && start == 0);
            v.Detail(level, () => start++);
            click(modal().buttons[0]);
            check("detail start", start == 1 && !shell.overlay.gameObject.activeSelf);
            level.isUnlocked = false;
            level.reason = "Hoàn thành bài trước";
            v.Detail(level, () => start++);
            check("locked start disabled", !modal().buttons[0].interactable);
            click(modal().buttons[1]);
            level.isUnlocked = true;
            string answer = "";
            int abandon = 0;
            v.Question(
                new PathQuestionDto
                {
                    sequence = 1,
                    totalItems = 10,
                    allowedSeconds = 15,
                    text = "Câu hỏi tiếng Việt",
                    options = new[] { new OptionDto { id = "a", text = "A" }, new OptionDto { id = "b", text = "B" } }
                },
                id => answer = id,
                () => abandon++);
            click(screen().content.GetComponentsInChildren<Button>()[1]);
            check("answer payload B", answer == "b");
            click(screen().buttons[0]);
            check("abandon callback", abandon == 1);
            v.Timer(4, 15);
            int next = 0;
            v.Feedback(
                new PathFeedbackDto { correct = true, correctAnswer = "A", explanation = "Giải thích" },
                () => next++);
            click(screen().buttons[0]);
            check("feedback next", next == 1);
            v.Question(
                new PathQuestionDto
                {
                    sequence = 1,
                    totalItems = 10,
                    allowedSeconds = 15,
                    text = "Một phần hai bằng hai phần tư.",
                    options = new[] {
                        new OptionDto { id = "true", text = "Đúng" },
                        new OptionDto { id = "false", text = "Sai" }
                        }
                },
                id => answer = id,
                () => { },
                true);
            var tfButtons = screen().content.GetComponentsInChildren<Button>();
            check(
                "TF two choices count="
                    + tfButtons.Length
                    + " selected="
                    + screen().name
                    + " matches="
                    + (screen() == go.GetComponent<LearningSceneScreens>().Get("question", catalog.trueFalse)),
                tfButtons.Length == 2
                    && screen() == go.GetComponent<LearningSceneScreens>().Get("question", catalog.trueFalse));
            check(
                "TF labels without MCQ prefix",
                tfButtons[0].GetComponentInChildren<TextMeshProUGUI>().text == "Đúng"
                    && tfButtons[1].GetComponentInChildren<TextMeshProUGUI>().text == "Sai");
            click(tfButtons[0]);
            check("TF true payload", answer == "true");
            click(tfButtons[1]);
            check("TF false payload", answer == "false");
            int boardSubmitted = 0, boardLeave = 0;
            MatchingPairDto[] boardPayload = null;
            var boardItem = new PathQuestionDto
            {
                sequence = 1,
                totalItems = 5,
                allowedSeconds = 45,
                text = "Ghép sáu cặp",
                left = Enumerable.Range(1, 6)
                    .Select(i => new MatchingCardDto { id = "l" + i, text = "Trái " + i })
                    .ToArray(),
                right = Enumerable.Range(1, 6)
                    .Select(i => new MatchingCardDto { id = "r" + i, text = "Phải " + i })
                    .ToArray()
            };
            v.Board(boardItem, p =>
            {
                boardSubmitted++;
                boardPayload = p;
            }, () => boardLeave++);
            var board = screen().GetComponent<MatchingBoardView>();
            var lb = board.leftColumn.GetComponentsInChildren<Button>();
            var rb = board.rightColumn.GetComponentsInChildren<Button>();
            check(
                "Matching6cards and empty submit disabled",
                lb.Length == 6 && rb.Length == 6 && !board.submit.interactable && board.PairCount == 0);
            click(lb[0]);
            check("Matching left selection hint", board.summary.text.Contains("bên phải"));
            click(rb[0]);
            check("Matching line created", board.PairCount == 1 && board.lines.left.Count == 1);
            click(lb[1]);
            click(rb[0]);
            check("Matching one-to-one reassignment", board.PairCount == 1 && board.GetPairs()[0].leftId == "l2");
            click(lb[1]);
            click(rb[0]);
            check("Matching unpair", board.PairCount == 0 && !board.submit.interactable);
            for (int i = 0; i < 6; i++)
            {
                click(lb[i]);
                click(rb[i]);
            }
            check("Matching six connections", board.PairCount == 6 && board.lines.left.Count == 6);
            check(
                "Matching sixth row fits",
                ((RectTransform)lb[5].transform).anchoredPosition.y
                    - ((RectTransform)lb[5].transform).rect.height >= -board.leftColumn.rect.height - 1);
            click(board.submit);
            check(
                "Matching payload submit",
                boardSubmitted == 1
                    && boardPayload.Length == 6
                    && boardPayload.All(p => p.leftId.Substring(1) == p.rightId.Substring(1)));
            board.Lock();
            board.SelectLeft("l1");
            board.SelectRight("r2");
            check(
                "Matching locked input",
                !board.submit.interactable && lb.All(b => !b.interactable) && board.PairCount == 6);
            click(screen().buttons[0]);
            check("Matching leave", boardLeave == 1);
            v.BoardFeedback(
                new PathFeedbackDto
                {
                    correctPairs = 5,
                    totalPairs = 6,
                    timedOut = true,
                    acceptedWithinGrace = true,
                    correctMappings = boardPayload,
                    awardedScore = 500,
                    explanation = "Giải thích"
                },
                boardItem,
                () => next++);
            check(
                "Matching partial timeout feedback",
                screen().texts[0].text == "Đã hết giờ"
                    && screen().texts[1].text.Contains("5 / 6")
                    && screen().texts[2].text.Contains("Trái 1"));
            click(screen().buttons[0]);
            check("Matching feedback continue", next == 2);
            int replay = 0, continueNext = 0;
            var result = new ResultDto { score = 100, correctUnits = 6, totalUnits = 10, accuracy = 60, stars = 1 };
            v.Results(result, level, level, () => replay++, () => back++, () => continueNext++);
            click(screen().buttons[0]);
            click(screen().buttons[1]);
            check("passing continue/back", continueNext == 1 && back == 2 && replay == 0);
            result.stars = 0;
            v.Results(result, level, null, () => replay++, () => back++, () => continueNext++);
            click(screen().buttons[0]);
            check("failed replay", replay == 1 && continueNext == 1);
            v.History(new HistoryReply { results = new[] { result } }, () => back++);
            click(screen().buttons[0]);
            check("history back", back == 3);
            int leave = 0;
            v.ConfirmLeave(() => leave++);
            click(modal().buttons[0]);
            check("leave cancel", leave == 0 && !shell.overlay.gameObject.activeSelf);
            v.ConfirmLeave(() => leave++);
            click(modal().buttons[1]);
            check("leave confirm", leave == 1);
            int retry = 0, relogin = 0;
            foreach (var error in new[] { "Mất kết nối", "HTTP 500", "Timeout" })
            {
                v.Error(error, () => retry++, () => relogin++);
                check(error + " shown", modal().texts[1].text == error);
                click(modal().buttons[0]);
                check(error + " retry closes modal", !shell.overlay.gameObject.activeSelf);
            }
            v.Error("Phiên hết hạn", () => retry++, () => relogin++);
            click(modal().buttons[1]);
            check("error relogin", retry == 3 && relogin == 1 && !shell.overlay.gameObject.activeSelf);
            v.Topics(new TopicsDto { topics = new TopicDto[0] }, _ => { }, () => { }, () => { });
            check("empty topics", screen().emptyState.activeSelf);
            v.History(new HistoryReply { results = new ResultDto[0] }, () => { });
            check("empty history", screen().emptyState.activeSelf);
            Directory.CreateDirectory("production/qa/evidence/ui-prefabs");
            File.WriteAllText(
                "production/qa/evidence/ui-prefabs/interaction-check.txt",
                "PASS "
                    + passed.Count
                    + " checks\n"
                    + string.Join("\n", passed)
                    + "\nUI callbacks only: real transport/retry/idempotency requires separate fault-injection verification.");
            Debug.Log("UI_INTERACTION_CHECK_PASS count=" + passed.Count);
        }
        finally
        {
            if (hadMotion)
                PlayerPrefs.SetInt("reducedMotion", previousMotion);
            else
                PlayerPrefs.DeleteKey("reducedMotion");
            PlayerPrefs.Save();
            if (controller)
                controller.enabled = enabled;
        }
    }
}
