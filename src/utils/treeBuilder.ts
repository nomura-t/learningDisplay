import type { QAEntry, TreeNode } from "../types/qa";

export function buildTree(entries: QAEntry[]): TreeNode {
  const root: TreeNode = { name: "Root", path: [], children: [], entries: [] };

  for (const entry of entries) {
    let current = root;
    for (let i = 0; i < entry.categoryPath.length; i++) {
      const segment = entry.categoryPath[i];
      let child = current.children.find((c) => c.name === segment);
      if (!child) {
        child = {
          name: segment,
          path: entry.categoryPath.slice(0, i + 1),
          children: [],
          entries: [],
        };
        current.children.push(child);
      }
      current = child;
    }
    current.entries.push(entry);
  }

  sortTree(root);
  return root;
}

function sortTree(node: TreeNode) {
  node.children.sort((a, b) => a.name.localeCompare(b.name));
  for (const child of node.children) {
    sortTree(child);
  }
  node.entries.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function countEntries(node: TreeNode): number {
  let count = node.entries.length;
  for (const child of node.children) {
    count += countEntries(child);
  }
  return count;
}

export function filterTree(node: TreeNode, query: string): TreeNode | null {
  const lower = query.toLowerCase();

  const matchedEntries = node.entries.filter(
    (e) =>
      e.question.toLowerCase().includes(lower) ||
      e.tags.some((t) => t.toLowerCase().includes(lower))
  );

  const matchedChildren = node.children
    .map((c) => filterTree(c, query))
    .filter((c): c is TreeNode => c !== null);

  if (matchedEntries.length === 0 && matchedChildren.length === 0) {
    return null;
  }

  return {
    ...node,
    entries: matchedEntries,
    children: matchedChildren,
  };
}
