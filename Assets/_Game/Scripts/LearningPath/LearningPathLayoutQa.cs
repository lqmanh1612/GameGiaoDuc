#if UNITY_EDITOR || DEVELOPMENT_BUILD
using System.Collections;
using System.Linq;
using UnityEngine;
using GameGiaoDuc.Slice;

namespace GameGiaoDuc.Learning
{
    public sealed partial class LearningPathController
    {
        // Presentation fixtures only: never sent to the API or persisted as progress.
        private IEnumerator LayoutQa()
        {
            view.Login(endpoint, (u, p, url) => { });
            yield return Capture("layout-00-role-login");
            var levels = Enumerable.Range(1, 12).Select(i => new PathLevelDto
            {
                id = "layout-" + i,
                title = "Bài " + i + ": Nhận biết và so sánh phân số",
                description = "Bài kiểm tra bố cục tiếng Việt.",
                gameMode = "CLASSIC_QUIZ",
                count = 10,
                seconds = 15,
                passPercent = 60,
                isUnlocked = i <= 2,
                completed = i == 1,
                available = i != 12,
                bestStars = i == 1 ? 3 : 0,
                reason = i == 12 ? "Phiên bản chưa hỗ trợ bài này." : "Hoàn thành bài trước để mở khóa."
            }).ToArray();
            var fixture = new PathDto
            {
                topic = new TopicDto { id = "layout", title = "QA — Lộ trình dài" },
                totalLevels = 12,
                completedLevels = 1,
                units = new[] { new UnitDto {
                    id = "layout-unit",
                    title = "Mười hai bài học",
                    order = 1,
                    levels = levels
                    } }
            };
            view.Path(fixture, 1, l => view.Detail(l, () => { }), () => { }, () => { }, () => { });
            yield return Capture("layout-01-top");
            view.Path(fixture, 0, l => view.Detail(l, () => { }), () => { }, () => { }, () => { });
            yield return Capture("layout-02-bottom");
            view.Detail(levels[11], () => { });
            yield return Capture("layout-03-disabled-detail");
            view.CloseModal();
            view.Question(new PathQuestionDto
            {
                sequence = 1,
                totalItems = 10,
                allowedSeconds = 15,
                text = string.Join(
                    " ",
                    Enumerable.Repeat(
                        "Một bạn chia chiếc bánh thành tám phần bằng nhau, rồi lấy ba phần. Hãy giải thích ý nghĩa của tử số và mẫu số trong phân số biểu diễn phần bánh đã lấy.",
                        6)),
                options = new[] {
                    new OptionDto {
                        id = "a",
                        text = "Tử số cho biết số phần đã lấy; mẫu số cho biết tổng số phần bằng nhau."
                        },
                    new OptionDto { id = "b", text = "Tử số là tổng số phần, mẫu số là số phần đã lấy." }
                    }
            }, _ => { }, () => { });
            view.Timer(4, 15);
            yield return Capture("layout-04-long-question");
            var unsupported = "";
            foreach (char c in "ĂăÂâĐđÊêÔôƠơƯưÀÁẢÃẠằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ")
                if (!view.theme.font.HasCharacter(c, true, true))
                    unsupported += c;
            Debug.Log(
                "LP_LAYOUT_QA VietnameseMissing="
                    + unsupported.Length
                    + " fixtureLevels=12; visual evidence requires inspection");
            busy = false;
        }
    }
}
#endif
