import { memo, useMemo } from 'react'
import styled from 'styled-components'
import { Folder, File, ChevronRight } from 'lucide-react'
import type { FileNode } from '../types'

interface FileTreeProps {
  files: FileNode[]
  selectedFile: string
  onFileSelect: (path: string, isDirectory: boolean) => void
}

interface TreeItemProps {
  node: FileNode
  depth: number
  isSelected: boolean
  onSelect: () => void
}

const TreeItemWrapper = styled.div<{ $depth: number; $isSelected: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px 4px ${props => props.$depth * 16 + 4}px;
  cursor: pointer;
  color: ${props => props.$isSelected ? '#569cd6' : '#d4d4d4'};
  font-size: 13px;
  background: ${props => props.$isSelected ? 'rgba(86, 156, 214, 0.1)' : 'transparent'};
  transition: background 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
`

const FolderIcon = styled(Folder)`
  color: #dcdcaa;
  flex-shrink: 0;
`

const FileIcon = styled(File)`
  color: #ce9178;
  flex-shrink: 0;
`

const ChevronIcon = styled.span<{ $expanded: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  color: #858585;
  transform: rotate(${props => props.$expanded ? '90deg' : '0deg'});
  transition: transform 0.15s ease;
`

const ItemLabel = styled.span`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const TreeItem = memo<TreeItemProps>(({ node, depth, isSelected, onSelect }) => {
  return (
    <TreeItemWrapper
      $depth={depth}
      $isSelected={isSelected}
      onClick={onSelect}
      role="treeitem"
      aria-selected={isSelected}
    >
      {node.isDirectory && (
        <ChevronIcon $expanded={node.children !== undefined}>
          <ChevronRight size={14} />
        </ChevronIcon>
      )}
      {node.isDirectory ? (
        <FolderIcon size={14} />
      ) : (
        <FileIcon size={14} />
      )}
      <ItemLabel title={node.path}>{node.path}</ItemLabel>
    </TreeItemWrapper>
  )
})

TreeItem.displayName = 'TreeItem'

const flattenFileTree = (
  nodes: FileNode[],
  depth: number = 0,
  result: Array<{ node: FileNode; depth: number }> = []
): Array<{ node: FileNode; depth: number }> => {
  for (const node of nodes) {
    result.push({ node, depth })
    if (node.isDirectory && node.children) {
      flattenFileTree(node.children, depth + 1, result)
    }
  }
  return result
}

const VirtualFileTree = memo<FileTreeProps>(({ 
  files, 
  selectedFile, 
  onFileSelect
}) => {
  const flattenedItems = useMemo(() => {
    return flattenFileTree(files)
  }, [files])

  if (flattenedItems.length === 0) {
    return <EmptyState>No files found</EmptyState>
  }

  return (
    <ScrollableContainer>
      {flattenedItems.map((item, index) => (
        <TreeItem
          key={`${item.node.path}-${index}`}
          node={item.node}
          depth={item.depth}
          isSelected={!item.node.isDirectory && selectedFile === item.node.path}
          onSelect={() => onFileSelect(item.node.path, item.node.isDirectory)}
        />
      ))}
    </ScrollableContainer>
  )
})

VirtualFileTree.displayName = 'VirtualFileTree'

const ScrollableContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
`

const EmptyState = styled.div`
  padding: 20px;
  color: #6b6b6b;
  font-size: 13px;
  text-align: center;
`

export default VirtualFileTree
