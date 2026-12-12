using UnityEngine;

namespace GameGiaoDuc.Learning
{
    public sealed class LearningUiCatalog : ScriptableObject
    {
        public UiShell shell;
        public UiScreen splash, login, topics, path, detail, question, feedback, result, history, leave, error;
        public UiScreen topicCard, unitHeader, levelNode, historyRow;
        public UiScreen trueFalse;
        public UiScreen home;
        public UiScreen matching, matchingFeedback;
        public UiScreen milestone;
        public float nodeLeft = 190, nodeRight = 430;
    }
}
