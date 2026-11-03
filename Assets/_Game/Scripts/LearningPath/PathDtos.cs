using System;
using GameGiaoDuc.Slice;
namespace GameGiaoDuc.Learning
{
    [Serializable] public class TopicsDto { public int schemaVersion; public TopicDto[] topics; }
    [Serializable] public class TopicDto { public string id, title; }
    [Serializable] public class PathDto { public int schemaVersion, totalLevels, completedLevels; public TopicDto topic; public UnitDto[] units; }
    [Serializable] public class UnitDto { public string id, title; public int order; public PathLevelDto[] levels; }
    [Serializable] public class PathLevelDto
    {
        public string id, topicId, unitId, title, description, gameMode, levelRevisionId, state, reason;
        public int order, count, seconds, passPercent, bestStars, bestScore;
        public bool isUnlocked, completed, available;
    }
    [Serializable] public class CreateSessionDto { public string levelId, requestId; }
    [Serializable] public class MatchingCardDto { public string id,text; }
    [Serializable] public class MatchingPairDto { public string leftId,rightId; }
    [Serializable] public class MatchingSubmitDto { public string itemId;public MatchingPairDto[] pairs; }
    [Serializable] public class MatchingTextAnswer { public string boardText,leftText,rightText; }
    [Serializable] public class PathQuestionDto : QuestionDto { public int totalScore, streak, allowedSeconds,totalPairs;public MatchingCardDto[] left,right; }
    [Serializable] public class PathFeedbackDto : FeedbackDto { public string correctAnswer, explanation;public int correctPairs,totalPairs;public bool acceptedWithinGrace;public MatchingPairDto[] correctMappings; }
    [Serializable] public class SessionStateDto : ResultDto { public string gameMode, lastItemId; public PathFeedbackDto feedback; }
    [Serializable] public class PathSessionDto : SessionReply { public string gameMode; }
    [Serializable] public class SmokeInput { public string DEMO_USERNAME, DEMO_PASSWORD, topicId, levelId; public int expiryWaitSeconds = 20;public MatchingTextAnswer[] matchingAnswers;public bool matchingTimeoutFirst; }
    [Serializable] public class AuthProof { public bool login, authenticated, expired, relogin, logout; public string transport = "UnityWebRequest cookie", platform; }
}
