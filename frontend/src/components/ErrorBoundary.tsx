import { Component, ErrorInfo, ReactNode } from 'react'
import styled from 'styled-components'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Error Boundary caught error:', error, errorInfo)
    this.setState({ error, errorInfo })
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null })
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ? (
        this.props.fallback
      ) : (
        <ErrorContainer>
          <ErrorCard>
            <ErrorIcon>
              <AlertTriangle size={48} />
            </ErrorIcon>
            <ErrorMessage>
              <h2>发生错误</h2>
              <p className="error-message">{this.state.error?.message || '未知错误'}</p>
              {this.state.errorInfo && (
                <DetailsSection>
                  <DetailsHeader>
                    <span>错误详情</span>
                  </DetailsHeader>
                  <pre className="error-stack">{this.state.errorInfo.componentStack}</pre>
                </DetailsSection>
              )}
              <ActionButtons>
                <RetryButton onClick={this.handleRetry}>
                  <RefreshCw size={16} />
                  <span>刷新页面</span>
                </RetryButton>
              </ActionButtons>
            </ErrorMessage>
          </ErrorCard>
        </ErrorContainer>
      )
    }

    return this.props.children
  }
}

const ErrorContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #1e1e1e;
`

const ErrorCard = styled.div`
  background: #252526;
  border: 1px solid #d32f2f;
  border-radius: 12px;
  padding: 32px;
  max-width: 600px;
  width: 90%;
  box-shadow: 0 10px 40px rgba(211, 47, 47, 0.2);
`

const ErrorIcon = styled.div`
  display: flex;
  justify-content: center;
  color: #d32f2f;
  margin-bottom: 24px;
`

const ErrorMessage = styled.div`
  text-align: center;

  h2 {
    color: #d32f2f;
    font-size: 24px;
    margin: 0 0 16px 0;
  }

  .error-message {
    color: #d4d4d4;
    font-size: 14px;
    margin: 0 0 20px 0;
    line-height: 1.6;
  }
`

const DetailsSection = styled.div`
  background: #1e1e1e;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
  max-height: 200px;
  overflow-y: auto;
`

const DetailsHeader = styled.div`
  color: #858585;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 12px;
`

const ActionButtons = styled.div`
  display: flex;
  justify-content: center;
  gap: 12px;
`

const RetryButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: #007acc;
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #0066b8;
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0, 122, 204, 0.3);
  }
`