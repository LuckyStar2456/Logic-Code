declare module 'react-window' {
  import { Component, CSSProperties, ReactNode } from 'react'

  export interface ListChildComponentProps {
    index: number
    style: CSSProperties
  }

  export interface ListProps {
    height: number
    width: number | string
    itemCount: number
    itemSize: number
    children: Component<ListChildComponentProps>
    className?: string
    style?: CSSProperties
  }

  export class FixedSizeList extends Component<ListProps> {}
}
