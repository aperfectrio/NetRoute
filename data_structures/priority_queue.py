"""Priority queue: always returns the item with the LOWEST priority number first."""
from data_structures.min_heap import MinHeap


class PriorityQueue:
    def __init__(self):
        self.heap = MinHeap()

    def push(self, item, priority):
        self.heap.push(priority, item)

    def pop(self):
        """Return (item, priority) with the smallest priority."""
        priority, item = self.heap.pop()
        return item, priority

    def is_empty(self):
        return self.heap.is_empty()

    def __len__(self):
        return len(self.heap)
