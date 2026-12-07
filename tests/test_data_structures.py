import unittest
from data_structures.queue import Queue
from data_structures.min_heap import MinHeap
from data_structures.priority_queue import PriorityQueue


class TestQueue(unittest.TestCase):
    def test_fifo_order(self):
        q = Queue()
        for x in "abc":
            q.enqueue(x)
        self.assertEqual([q.dequeue(), q.dequeue(), q.dequeue()], ["a", "b", "c"])
        self.assertTrue(q.is_empty())

    def test_empty_dequeue_raises(self):
        with self.assertRaises(IndexError):
            Queue().dequeue()


class TestHeap(unittest.TestCase):
    def test_pops_in_sorted_order(self):
        heap = MinHeap()
        for p in [5, 1, 9, 3, 7, 2, 8]:
            heap.push(p, f"n{p}")
        self.assertEqual([heap.pop()[0] for _ in range(7)], [1, 2, 3, 5, 7, 8, 9])

    def test_priority_queue(self):
        pq = PriorityQueue()
        pq.push("far", 10)
        pq.push("near", 1)
        self.assertEqual(pq.pop(), ("near", 1))
        self.assertEqual(len(pq), 1)
