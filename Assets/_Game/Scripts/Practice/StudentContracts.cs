using System;
using System.Linq;
using System.Text;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;
using UnityEngine;

namespace GameGiaoDuc.Practice
{
    [Serializable]
    public sealed class StudentCounts
    {
        public int MULTIPLE_CHOICE, TRUE_FALSE, MATCHING;

        public int For(string type) => type == "MATCHING"
            ? MATCHING
            : type == "TRUE_FALSE" ? TRUE_FALSE : MULTIPLE_CHOICE;
    }

    [Serializable]
    public sealed class StudentSet
    {
        public string id, title, teacher;
        public TopicDto topic;
        public StudentCounts counts;
    }

    [Serializable]
    public sealed class StudentModeRule
    {
        public string type;
        public int count;
        public bool repeat;
    }

    [Serializable]
    public sealed class StudentModeRules
    {
        public StudentModeRule CLASSIC_QUIZ, TRUE_FALSE, MATCHING_PAIRS, KNOWLEDGE_DEFENSE, MONSTER_BRAWL;

        public StudentModeRule Get(string mode) => mode == "CLASSIC_QUIZ"
            ? CLASSIC_QUIZ
            : mode == "TRUE_FALSE"
                ? TRUE_FALSE
                : mode == "MATCHING_PAIRS"
                    ? MATCHING_PAIRS
                    : mode == "KNOWLEDGE_DEFENSE" ? KNOWLEDGE_DEFENSE : MONSTER_BRAWL;
    }

    [Serializable]
    public sealed class StudentSetsReply
    {
        public StudentSet[] quizSets;
        public StudentModeRules modes;
    }

    [Serializable]
    public sealed class StudentPracticeQuestion
    {
        public string text;
        public OptionDto[] options;
        public MatchingCardDto[] left, right;
    }

    [Serializable]
    public sealed class StudentPracticeFeedback
    {
        public bool correct;
        public int correctCount, total;
        public string explanation, correctOptionId;
        public MatchingPairDto[] correctPairs;
    }

    [Serializable]
    public sealed class StudentPracticeRun
    {
        public string classroomId, quizSetId, mode, title, status;
        public StudentPracticeQuestion[] questions;
        public StudentPracticeFeedback[] feedback;
    }

    [Serializable]
    public sealed class StudentPracticeSummary
    {
        public string id, classroomId, classroomName, quizSetId, title, mode, status, createdAt, clientOutcome;
        public int answeredPrompts, totalPrompts, correctUnits, totalUnits;
        public float accuracy;
    }

    [Serializable]
    public sealed class StudentPracticeHistory
    {
        public StudentPracticeSummary[] runs;
        public int total, offset, limit;
    }

    [Serializable]
    public sealed class StudentAccount
    {
        public string id, username, displayName, role, verifiedEmail, emailVerifiedAt;
    }

    [Serializable]
    public sealed class StudentAccountReply
    {
        public StudentAccount user;
    }

    [Serializable]
    public sealed class StudentOk
    {
        public bool ok, emailVerificationSent;
        public string message;
    }

    [Serializable]
    public class StudentRegistration
    {
        public string username, displayName, password, role = "STUDENT";
    }

    [Serializable]
    public sealed class StudentEmailRegistration : StudentRegistration
    {
        public string email;
    }

    [Serializable]
    public sealed class StudentNameBody
    {
        public string displayName;
    }

    [Serializable]
    public sealed class StudentPasswordBody
    {
        public string currentPassword, newPassword, confirmation;
    }

    [Serializable]
    public sealed class StudentEmailBody
    {
        public string email, currentPassword;
    }

    [Serializable]
    public sealed class StudentResetRequest
    {
        public string identifier;
    }

    [Serializable]
    public sealed class StudentEmailToken
    {
        public string token;
    }

    [Serializable]
    public sealed class StudentResetBody
    {
        public string token, newPassword, confirmation;
    }

    [Serializable]
    public sealed class StudentOptionAnswer
    {
        public int index;
        public string optionId;
    }

    [Serializable]
    public sealed class StudentPairAnswer
    {
        public int index;
        public MatchingPairDto[] pairs;
    }

    [Serializable]
    public sealed class StudentStopBody
    {
        public string outcome = "STOPPED";
    }

    public static class StudentPracticeRules
    {
        public static readonly string[] Modes = {
            "CLASSIC_QUIZ",
            "TRUE_FALSE",
            "MATCHING_PAIRS",
            "KNOWLEDGE_DEFENSE",
            "MONSTER_BRAWL"
            };

        public static bool Quiz(string mode) => Array.IndexOf(Modes, mode) is >= 0 and < 3;

        public static string Label(string mode) => mode == "CLASSIC_QUIZ"
            ? "Classic Quiz"
            : mode == "TRUE_FALSE"
                ? "Đúng / Sai"
                : mode == "MATCHING_PAIRS"
                    ? "Ghép cặp"
                    : mode == "KNOWLEDGE_DEFENSE" ? "Knowledge Defense" : "Monster Brawl";

        public static bool CanPlay(
            StudentSet set,
            StudentModeRule rule) => set?.counts != null
                && rule != null
                && rule.count > 0
                && set.counts.For(rule.type) >= (rule.repeat ? 1 : rule.count);

        public static int Correct(StudentPracticeRun run) => (run.feedback
            ?? Array.Empty<StudentPracticeFeedback>()).Sum(f => f.correctCount);

        public static int Total(StudentPracticeRun run) => (run.feedback
            ?? Array.Empty<StudentPracticeFeedback>()).Sum(f => f.total);

        public static bool CanResume(StudentPracticeRun run) => run.status == "ACTIVE"
            && Quiz(run.mode)
            && (run.feedback?.Length ?? 0) < (run.questions?.Length ?? 0);

        public static bool Password(string password) => password != null
            && password.Length >= 12
            && password.Length <= 72
            && Encoding.UTF8.GetByteCount(password) <= 72;

        public static string Status(string status) => status == "ACTIVE"
            ? "Đang trả lời"
            : status == "ANSWERED" ? "Đã trả lời đủ" : status == "EXPIRED" ? "Đã hết hạn" : "Dừng giữa chừng";

        public static bool EmailToken(string input, string endpoint, string purpose, out string token)
        {
            token = null;
            input = (input ?? "").Trim();
            if (input.Length == 64 && input.All(c => c is >= 'a' and <= 'f' or >= '0' and <= '9'))
            {
                token = input;
                return true;
            }
            if (!Uri.TryCreate(input, UriKind.Absolute, out var link)
                || !Uri.TryCreate(endpoint, UriKind.Absolute, out var api)
                || link.GetLeftPart(UriPartial.Authority) != api.GetLeftPart(UriPartial.Authority))
                return false;
            string prefix = "#email/" + purpose + "/";
            return link.AbsolutePath.TrimEnd('/') == "/cms"
                && link.Fragment.StartsWith(prefix, StringComparison.Ordinal)
                && EmailToken(link.Fragment.Substring(prefix.Length), endpoint, purpose, out token);
        }
    }
}
