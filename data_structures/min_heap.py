"""A binary min-heap stored in a list. Entries are (priority, value) tuples."""


class MinHeap:
    def __init__(self):
        self.items = []

    def push(self, priority, value):
        self.items.append((priority, value))
        self._sift_up(len(self.items) - 1)

    def pop(self):
        """Remove and return the (priority, value) with the smallest priority."""
        if self.is_empty():
            raise IndexError("pop from empty heap")
        smallest = self.items[0]
        last = self.items.pop()
        if self.items:
            self.items[0] = last  # move last item to the root, then fix the heap
            self._sift_down(0)
        return smallest

    def is_empty(self):
        return len(self.items) == 0

    def __len__(self):
        return len(self.items)

    def _sift_up(self, index):
        # Swap with the parent while smaller than the parent.
        while index > 0:
            parent = (index - 1) // 2
            if self.items[index] >= self.items[parent]:
                break
            self.items[index], self.items[parent] = self.items[parent], self.items[index]
            index = parent

    def _sift_down(self, index):
        # Swap with the smaller child while larger than that child.
        size = len(self.items)
        while True:
            left, right, smallest = 2 * index + 1, 2 * index + 2, index
            if left < size and self.items[left] < self.items[smallest]:
                smallest = left
            if right < size and self.items[right] < self.items[smallest]:
                smallest = right
            if smallest == index:
                break
            self.items[index], self.items[smallest] = self.items[smallest], self.items[index]
            index = smallest
