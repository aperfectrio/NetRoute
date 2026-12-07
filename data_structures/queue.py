"""A simple FIFO queue (first in, first out) used by BFS."""


class Queue:
    def __init__(self):
        self.items = []
        self.head = 0  # index of the front item; avoids slow list.pop(0)

    def enqueue(self, item):
        self.items.append(item)

    def dequeue(self):
        if self.is_empty():
            raise IndexError("dequeue from empty queue")
        item = self.items[self.head]
        self.head += 1
        return item

    def is_empty(self):
        return self.head >= len(self.items)

    def __len__(self):
        return len(self.items) - self.head
