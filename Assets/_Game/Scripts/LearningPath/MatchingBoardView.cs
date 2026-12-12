using System;
using System.Collections.Generic;
using System.Linq;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    public sealed class MatchingBoardView : MonoBehaviour
    {
        public RectTransform leftColumn, rightColumn;
        public Button cardPrefab, submit;
        public TextMeshProUGUI summary, details;
        public ScrollRect detailScroll;
        public MatchingLines lines;
        public LearningTheme theme;
        private PathQuestionDto board;
        private Action<MatchingPairDto[]> send;
        private readonly Dictionary<string, string> pairs = new Dictionary<string, string>();
        private readonly Dictionary<string, Button> leftButtons = new Dictionary<string, Button>(),
            rightButtons = new Dictionary<string, Button>();
        private string selected;
        private bool locked;

        public int PairCount => pairs.Count;

        public void Initialize(PathQuestionDto item, Action<MatchingPairDto[]> onSubmit)
        {
            foreach (Transform child in leftColumn)
            {
                child.gameObject.SetActive(false);
                Destroy(child.gameObject);
            }
            foreach (Transform child in rightColumn)
            {
                child.gameObject.SetActive(false);
                Destroy(child.gameObject);
            }
            leftButtons.Clear();
            rightButtons.Clear();
            board = item;
            send = onSubmit;
            pairs.Clear();
            selected = null;
            locked = false;
            foreach (var card in item.left)
            {
                var b = Instantiate(cardPrefab, leftColumn);
                b.GetComponentInChildren<TextMeshProUGUI>().text = card.text;
                b.onClick.RemoveAllListeners();
                b.onClick.AddListener(() => SelectLeft(card.id));
                leftButtons.Add(card.id, b);
            }
            foreach (var card in item.right)
            {
                var b = Instantiate(cardPrefab, rightColumn);
                b.GetComponentInChildren<TextMeshProUGUI>().text = card.text;
                b.onClick.RemoveAllListeners();
                b.onClick.AddListener(() => SelectRight(card.id));
                rightButtons.Add(card.id, b);
            }
            submit.onClick.RemoveAllListeners();
            submit.onClick.AddListener(() =>
            {
                if (!locked && pairs.Count > 0)
                    send(GetPairs());
            });
            Refresh();
            ShowDetails("");
        }

        public void SelectLeft(string id)
        {
            if (locked || !leftButtons.ContainsKey(id))
                return;
            selected = id;
            ShowDetails("Thẻ trái: " + board.left.First(c => c.id == id).text);
            Refresh();
        }

        public void SelectRight(string id)
        {
            if (locked || selected == null || !rightButtons.ContainsKey(id))
                return;
            var left = selected;
            if (pairs.TryGetValue(left, out var old) && old == id)
                pairs.Remove(left);
            else
            {
                foreach (var duplicate in pairs.Where(p => p.Value == id).Select(p => p.Key).ToArray())
                    pairs.Remove(duplicate);
                pairs[left] = id;
            }
            selected = null;
            ShowDetails(board.left.First(c => c.id == left).text + " ↔ " + board.right.First(c => c.id == id).text);
            Refresh();
        }

        public MatchingPairDto[] GetPairs() => pairs.OrderBy(p => p.Key)
            .Select(p => new MatchingPairDto { leftId = p.Key, rightId = p.Value })
            .ToArray();

        public void Lock()
        {
            locked = true;
            Refresh();
        }

        private void Refresh()
        {
            foreach (var b in leftButtons)
            {
                b.Value.interactable = !locked;
                b.Value.image.color = b.Key == selected
                    ? theme.gold
                    : pairs.ContainsKey(b.Key) ? new Color(.82f, .95f, .87f) : Color.white;
            }
            foreach (var b in rightButtons)
            {
                b.Value.interactable = !locked;
                b.Value.image.color = pairs.ContainsValue(b.Key) ? new Color(.82f, .95f, .87f) : Color.white;
            }
            submit.interactable = !locked && pairs.Count > 0;
            summary.text = "Đã ghép "
                + pairs.Count
                + " / "
                + board.left.Length
                + " cặp · "
                + (locked ? "Đang kiểm tra…" : selected != null ? "Chọn thẻ bên phải" : "Chọn thẻ trái rồi thẻ phải");
            lines.left.Clear();
            lines.right.Clear();
            foreach (var p in pairs)
            {
                lines.left.Add((RectTransform)leftButtons[p.Key].transform);
                lines.right.Add((RectTransform)rightButtons[p.Value].transform);
            }
            Canvas.ForceUpdateCanvases();
            lines.SetVerticesDirty();
        }

        private void ShowDetails(string text)
        {
            details.text = board.text + (text.Length > 0 ? "\n" + text : "");
            var height = Mathf.Max(
                detailScroll.viewport.rect.height,
                details.GetPreferredValues(details.text, details.rectTransform.rect.width, 0).y);
            details.rectTransform.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, height);
            detailScroll.content.SetSizeWithCurrentAnchors(RectTransform.Axis.Vertical, height);
            detailScroll.verticalNormalizedPosition = 1;
        }
    }
}
