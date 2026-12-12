using System;
using System.Collections.Generic;

namespace GameGiaoDuc.Learning
{
    [Flags]
    public enum LessonMilestone
    {
        None = 0, ThreeCorrect = 1, Halfway = 2
    }

    // Ephemeral presentation state only. Never changes server scoring or progress.
    public sealed class LessonMilestones
    {
        private readonly HashSet<string> observed = new HashSet<string>();
        private string session;
        private int streak;
        private LessonMilestone reached;
        public LessonMilestone Pending { get; private set; }
        public int Completed { get; private set; }
        public int Total { get; private set; }

        public void Begin(string sessionId)
        {
            if (session == sessionId)
                return; // An idempotent start retry is the same run.
            Clear();
            session = sessionId;
        }

        public void Clear()
        {
            session = null;
            streak = Completed = Total = 0;
            reached = Pending = LessonMilestone.None;
            observed.Clear();
        }

        public void Observe(string itemId, int sequence, int total, bool correct)
        {
            if (string.IsNullOrEmpty(session) || string.IsNullOrEmpty(itemId) ||
                sequence <= Completed || sequence < 1 || sequence > total || !observed.Add(itemId))
                return;
            // A skipped item cannot count towards three consecutive confirmed answers.
            streak = correct ? (sequence == Completed + 1 ? streak + 1 : 1) : 0;
            Completed = sequence;
            Total = total;
            if (sequence == total)
                return; // Final results already celebrate completion.
            var next = LessonMilestone.None;
            if (streak >= 3)
                next |= LessonMilestone.ThreeCorrect;
            if (total >= 2 && sequence >= (total + 1) / 2)
                next |= LessonMilestone.Halfway;
            next &= ~reached;
            reached |= next;
            Pending |= next;
        }

        public LessonMilestone Consume()
        {
            var value = Pending;
            Pending = LessonMilestone.None;
            return value;
        }
    }
}
